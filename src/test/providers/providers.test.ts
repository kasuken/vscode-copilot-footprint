import * as assert from 'assert';
import * as path from 'path';
import {
	CopilotChatUsageProvider,
	extractCurrentMonthDebugLogTokens,
	type DebugLogDirEntry,
	type DebugLogFileSystem,
} from '../../providers/CopilotChatUsageProvider';
import { ManualUsageProvider } from '../../providers/ManualUsageProvider';
import { MockUsageProvider } from '../../providers/MockUsageProvider';
import { aggregateTokenUsageForMonth } from '../../providers/OfficialCopilotMetricsProvider';
import { UsageStore } from '../../storage/UsageStore';
import { InMemoryMemento } from '../support/InMemoryMemento';
import type { ConfigurationService } from '../../services/ConfigurationService';

function createDebugLogFileSystem(
	directories: Record<string, DebugLogDirEntry[]>,
	files: Record<string, string>
): DebugLogFileSystem {
	return {
		async readDirectory(directoryPath) {
			const entries = directories[directoryPath];
			if (!entries) {
				throw new Error(`ENOENT: ${directoryPath}`);
			}

			return entries;
		},
		async readFile(filePath) {
			const content = files[filePath];
			if (content === undefined) {
				throw new Error(`ENOENT: ${filePath}`);
			}

			return content;
		},
	};
}

function configStub(enabled: boolean): ConfigurationService {
	return { isLocalCopilotChatProviderEnabled: () => enabled } as unknown as ConfigurationService;
}

suite('Usage providers', () => {
	test('mock provider returns a current-month snapshot', async () => {
		const now = new Date(2026, 5, 29, 10, 42);
		const provider = new MockUsageProvider(() => now);

		const snapshot = await provider.getCurrentMonthUsage();

		assert.strictEqual(snapshot.month, '2026-06');
		assert.strictEqual(snapshot.totalTokens, 13_610_526);
		assert.strictEqual(snapshot.inputTokens + snapshot.outputTokens, snapshot.totalTokens);
		assert.strictEqual(snapshot.capturedAt, now.toISOString());
	});

	test('manual provider is available only after current-month manual usage is saved', async () => {
		const now = new Date(2026, 5, 29, 10, 42);
		const store = new UsageStore(new InMemoryMemento(), () => now);
		const provider = new ManualUsageProvider(() => store.getManualUsage(), () => now);

		assert.strictEqual(await provider.isAvailable(), false);

		await store.saveManualUsage(120, 80);
		const snapshot = await provider.getCurrentMonthUsage();

		assert.strictEqual(await provider.isAvailable(), true);
		assert.strictEqual(snapshot.month, '2026-06');
		assert.strictEqual(snapshot.inputTokens, 120);
		assert.strictEqual(snapshot.outputTokens, 80);
		assert.strictEqual(snapshot.totalTokens, 200);
	});

	test('official metrics aggregation uses current-month token usage from report rows', () => {
		const tokens = aggregateTokenUsageForMonth([
			{
				day: '2026-06-28',
				totals_by_cli: {
					token_usage: {
						prompt_tokens_sum: 1_200,
						output_tokens_sum: 800,
					},
				},
			},
			{
				day: '2026-05-31',
				totals_by_cli: {
					token_usage: {
						prompt_tokens_sum: 10_000,
						output_tokens_sum: 10_000,
					},
				},
			},
		], '2026-06');

		assert.deepStrictEqual(tokens, {
			inputTokens: 1_200,
			outputTokens: 800,
		});
	});

	test('official metrics aggregation handles aggregate report day totals', () => {
		const tokens = aggregateTokenUsageForMonth({
			day_totals: [
				{
					day_partition: '2026-06-28',
					totals_by_cli: {
						token_usage: {
							prompt_tokens_sum: 2_000,
							output_tokens_sum: 900,
						},
					},
				},
				{
					day_partition: '2026-06-29',
					totals_by_cli: {
						token_usage: {
							input_tokens_sum: 3_000,
							output_tokens_sum: 1_100,
						},
					},
				},
			],
		}, '2026-06');

		assert.deepStrictEqual(tokens, {
			inputTokens: 5_000,
			outputTokens: 2_000,
		});
	});

	test('local Copilot Chat extraction sums only current-month llm_request tokens', () => {
		const inMonthTs = new Date(2026, 5, 15, 9, 0, 0).getTime();
		const previousMonthTs = new Date(2026, 4, 20, 9, 0, 0).getTime();
		const content = [
			JSON.stringify({ ts: inMonthTs, type: 'llm_request', attrs: { model: 'gpt-4o', inputTokens: 1_000, outputTokens: 200 } }),
			JSON.stringify({ ts: inMonthTs, type: 'llm_request', attrs: { inputTokens: 500, outputTokens: 50 } }),
			JSON.stringify({ ts: previousMonthTs, type: 'llm_request', attrs: { inputTokens: 9_999, outputTokens: 9_999 } }),
			JSON.stringify({ ts: inMonthTs, type: 'session_start', attrs: {} }),
			'not-valid-json',
		].join('\n');

		const tokens = extractCurrentMonthDebugLogTokens(content, '2026-06');

		assert.deepStrictEqual(tokens, {
			inputTokens: 1_500,
			outputTokens: 250,
		});
	});

	test('local Copilot Chat provider aggregates current-month tokens from flat and nested debug logs', async () => {
		const now = new Date(2026, 5, 29, 10, 42);
		const inMonthTs = new Date(2026, 5, 15, 9, 0, 0).getTime();
		const previousMonthTs = new Date(2026, 4, 20, 9, 0, 0).getTime();

		const userPath = path.join(path.sep, 'tmp', 'vscode-user');
		const workspaceStorage = path.join(userPath, 'workspaceStorage');
		const workspacePath = path.join(workspaceStorage, 'ws-hash');
		const debugLogs = path.join(workspacePath, 'GitHub.copilot-chat', 'debug-logs');
		const flatLog = path.join(debugLogs, 'session-a.jsonl');
		const nestedDir = path.join(debugLogs, 'session-b');
		const nestedLog = path.join(nestedDir, 'main.jsonl');

		const fileSystem = createDebugLogFileSystem(
			{
				[workspaceStorage]: [{ name: 'ws-hash', isDirectory: true }],
				[workspacePath]: [{ name: 'GitHub.copilot-chat', isDirectory: true }],
				[debugLogs]: [
					{ name: 'session-a.jsonl', isDirectory: false },
					{ name: 'session-b', isDirectory: true },
					{ name: 'models.json', isDirectory: false },
				],
				[nestedDir]: [{ name: 'main.jsonl', isDirectory: false }],
			},
			{
				[flatLog]: [
					JSON.stringify({ ts: inMonthTs, type: 'llm_request', attrs: { inputTokens: 1_000, outputTokens: 200 } }),
					JSON.stringify({ ts: previousMonthTs, type: 'llm_request', attrs: { inputTokens: 9_999, outputTokens: 9_999 } }),
				].join('\n'),
				[nestedLog]: JSON.stringify({ ts: inMonthTs, type: 'llm_request', attrs: { inputTokens: 500, outputTokens: 50 } }),
			}
		);

		const provider = new CopilotChatUsageProvider(configStub(true), () => now, () => [userPath], fileSystem);

		assert.strictEqual(await provider.isAvailable(), true);

		const snapshot = await provider.getCurrentMonthUsage();

		assert.strictEqual(snapshot.month, '2026-06');
		assert.strictEqual(snapshot.inputTokens, 1_500);
		assert.strictEqual(snapshot.outputTokens, 250);
		assert.strictEqual(snapshot.totalTokens, 1_750);
		assert.strictEqual(snapshot.capturedAt, now.toISOString());
	});

	test('local Copilot Chat provider is unavailable when disabled by configuration', async () => {
		const provider = new CopilotChatUsageProvider(configStub(false), () => new Date(2026, 5, 29), () => []);

		assert.strictEqual(await provider.isAvailable(), false);
	});

	test('local Copilot Chat provider throws when no current-month usage is found', async () => {
		const now = new Date(2026, 5, 29, 10, 42);
		const userPath = path.join(path.sep, 'tmp', 'empty-user');
		const fileSystem = createDebugLogFileSystem({}, {});
		const provider = new CopilotChatUsageProvider(configStub(true), () => now, () => [userPath], fileSystem);

		await assert.rejects(() => provider.getCurrentMonthUsage());
	});
});