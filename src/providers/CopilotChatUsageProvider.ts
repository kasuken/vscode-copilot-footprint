import { promises as fs } from 'fs';
import * as os from 'os';
import * as path from 'path';

import type { CurrentMonthUsageSnapshot } from '../impact/types';
import type { ConfigurationService } from '../services/ConfigurationService';
import { getMonthKey } from '../storage/UsageStore';
import type { UsageProvider } from './UsageProvider';

export interface TokenAccumulator {
	inputTokens: number;
	outputTokens: number;
}

export interface DebugLogDirEntry {
	name: string;
	isDirectory: boolean;
}

export interface DebugLogFileSystem {
	readDirectory(directoryPath: string): Promise<DebugLogDirEntry[]>;
	readFile(filePath: string): Promise<string>;
}

/** VS Code desktop variants that store Copilot Chat session data. */
const VSCODE_VARIANTS = [
	'Code',
	'Code - Insiders',
	'Code - Exploration',
	'VSCodium',
	'Cursor',
] as const;

/** Extension storage folders that contain a `debug-logs` directory. */
const COPILOT_EXT_FOLDERS = [
	'GitHub.copilot-chat',
	'github.copilot-chat',
	'GitHub.copilot',
	'github.copilot',
] as const;

const nodeDebugLogFileSystem: DebugLogFileSystem = {
	async readDirectory(directoryPath) {
		const entries = await fs.readdir(directoryPath, { withFileTypes: true });
		return entries.map(entry => ({ name: entry.name, isDirectory: entry.isDirectory() }));
	},
	async readFile(filePath) {
		return fs.readFile(filePath, 'utf8');
	},
};

/**
 * Reads GitHub Copilot Chat token usage from the local VS Code debug logs, the
 * same data source used by the GitHub Copilot Token Tracker extension.
 *
 * Each Copilot Chat request is recorded as an `llm_request` event in a
 * `debug-logs` JSONL file with real `inputTokens` / `outputTokens` counts and a
 * millisecond timestamp. Only events captured in the current month are summed,
 * keeping the provider aligned with the current-month-snapshot-only rule.
 *
 * The provider reads local files only — no usage data leaves the machine.
 */
export class CopilotChatUsageProvider implements UsageProvider {
	readonly id = 'copilotChatLocal';
	readonly name = 'Local Copilot Chat Logs';
	readonly isExperimental = false;

	constructor(
		private readonly configurationService: ConfigurationService,
		private readonly nowProvider: () => Date = () => new Date(),
		private readonly userPathsProvider: () => string[] = getVSCodeUserPaths,
		private readonly fileSystem: DebugLogFileSystem = nodeDebugLogFileSystem
	) {}

	async isAvailable(): Promise<boolean> {
		return this.configurationService.isLocalCopilotChatProviderEnabled();
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		const now = this.nowProvider();
		const month = getMonthKey(now);
		const files = await this.discoverDebugLogFiles();

		const totals: TokenAccumulator = { inputTokens: 0, outputTokens: 0 };
		for (const file of files) {
			let content: string;
			try {
				content = await this.fileSystem.readFile(file);
			} catch {
				continue;
			}

			const tokens = extractCurrentMonthDebugLogTokens(content, month);
			totals.inputTokens += tokens.inputTokens;
			totals.outputTokens += tokens.outputTokens;
		}

		if (totals.inputTokens === 0 && totals.outputTokens === 0) {
			throw new Error('No current-month Copilot Chat token usage was found in the local debug logs.');
		}

		return {
			capturedAt: now.toISOString(),
			month,
			inputTokens: totals.inputTokens,
			outputTokens: totals.outputTokens,
			totalTokens: totals.inputTokens + totals.outputTokens,
		};
	}

	private async discoverDebugLogFiles(): Promise<string[]> {
		const files: string[] = [];
		for (const userPath of this.userPathsProvider()) {
			const workspaceStoragePath = path.join(userPath, 'workspaceStorage');
			const workspaceDirs = await this.safeReadDirectory(workspaceStoragePath);
			for (const workspaceDir of workspaceDirs) {
				if (!workspaceDir.isDirectory) {
					continue;
				}

				const workspacePath = path.join(workspaceStoragePath, workspaceDir.name);
				const extEntries = await this.safeReadDirectory(workspacePath);
				const extFolders = new Set(extEntries.filter(entry => entry.isDirectory).map(entry => entry.name));
				for (const extFolder of COPILOT_EXT_FOLDERS) {
					if (!extFolders.has(extFolder)) {
						continue;
					}

					const debugLogsPath = path.join(workspacePath, extFolder, 'debug-logs');
					await this.collectJsonlFiles(debugLogsPath, files);
				}
			}
		}

		return files;
	}

	private async collectJsonlFiles(debugLogsPath: string, files: string[]): Promise<void> {
		for (const entry of await this.safeReadDirectory(debugLogsPath)) {
			const entryPath = path.join(debugLogsPath, entry.name);
			if (entry.isDirectory) {
				for (const nested of await this.safeReadDirectory(entryPath)) {
					if (!nested.isDirectory && nested.name.endsWith('.jsonl')) {
						files.push(path.join(entryPath, nested.name));
					}
				}
			} else if (entry.name.endsWith('.jsonl')) {
				files.push(entryPath);
			}
		}
	}

	private async safeReadDirectory(directoryPath: string): Promise<DebugLogDirEntry[]> {
		try {
			return await this.fileSystem.readDirectory(directoryPath);
		} catch {
			return [];
		}
	}
}

/**
 * Sums `inputTokens` / `outputTokens` from the `llm_request` events in a single
 * Copilot Chat debug-log file, keeping only events captured in `month`
 * (formatted as `YYYY-MM`). Malformed lines are skipped.
 */
export function extractCurrentMonthDebugLogTokens(content: string, month: string): TokenAccumulator {
	const totals: TokenAccumulator = { inputTokens: 0, outputTokens: 0 };

	for (const line of content.split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed) {
			continue;
		}

		let event: unknown;
		try {
			event = JSON.parse(trimmed);
		} catch {
			continue;
		}

		if (!isRecord(event) || event.type !== 'llm_request') {
			continue;
		}

		const timestamp = getNumber(event.ts);
		if (timestamp === undefined || getMonthKey(new Date(timestamp)) !== month) {
			continue;
		}

		const attrs = isRecord(event.attrs) ? event.attrs : undefined;
		if (!attrs) {
			continue;
		}

		totals.inputTokens += getNumber(attrs.inputTokens) ?? 0;
		totals.outputTokens += getNumber(attrs.outputTokens) ?? 0;
	}

	return totals;
}

/** Candidate VS Code "User" directories that may contain Copilot Chat debug logs. */
export function getVSCodeUserPaths(): string[] {
	const platform = os.platform();
	const homeDirectory = os.homedir();
	const paths: string[] = [];

	if (platform === 'win32') {
		const appDataPath = process.env.APPDATA ?? path.join(homeDirectory, 'AppData', 'Roaming');
		for (const variant of VSCODE_VARIANTS) {
			paths.push(path.join(appDataPath, variant, 'User'));
		}
	} else if (platform === 'darwin') {
		for (const variant of VSCODE_VARIANTS) {
			paths.push(path.join(homeDirectory, 'Library', 'Application Support', variant, 'User'));
		}
	} else {
		const xdgConfigHome = process.env.XDG_CONFIG_HOME ?? path.join(homeDirectory, '.config');
		for (const variant of VSCODE_VARIANTS) {
			paths.push(path.join(xdgConfigHome, variant, 'User'));
		}
	}

	paths.push(
		path.join(homeDirectory, '.vscode-server', 'data', 'User'),
		path.join(homeDirectory, '.vscode-server-insiders', 'data', 'User')
	);

	return paths;
}

function getNumber(value: unknown): number | undefined {
	return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}
