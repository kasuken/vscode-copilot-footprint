import * as vscode from 'vscode';

import type { CurrentMonthUsageSnapshot } from '../impact/types';
import type { ConfigurationService } from '../services/ConfigurationService';
import { getMonthKey } from '../storage/UsageStore';
import type { UsageProvider } from './UsageProvider';

interface GitHubSession {
	accessToken: string;
}

interface FetchResponse {
	ok: boolean;
	status: number;
	json(): Promise<unknown>;
}

interface MetricsReportReference {
	download_links?: unknown;
	report_end_day?: unknown;
	report_day?: unknown;
}

interface TokenAccumulator {
	inputTokens: number;
	outputTokens: number;
}

type GetSession = () => Thenable<GitHubSession | undefined>;
type FetchJson = (url: string, init?: RequestInit) => Promise<FetchResponse>;

export class OfficialCopilotMetricsProvider implements UsageProvider {
	readonly id = 'official';
	readonly name = 'GitHub Copilot Metrics';
	readonly isExperimental = false;

	constructor(
		private readonly configurationService: ConfigurationService,
		private readonly nowProvider: () => Date = () => new Date(),
		private readonly getSession: GetSession = () => vscode.authentication.getSession(
			'github',
			['read:org'],
			{ createIfNone: false }
		),
		private readonly fetchJson: FetchJson = (url, init) => fetch(url, init)
	) {}

	async isAvailable(): Promise<boolean> {
		if (!this.getMetricsEndpoint()) {
			return false;
		}

		return (await this.getSession()) !== undefined;
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		const endpoint = this.getMetricsEndpoint();
		const session = await this.getSession();
		if (!endpoint || !session) {
			throw new Error('GitHub Copilot metrics provider is not configured or authenticated.');
		}

		const reportReference = await this.fetchGitHubJson<MetricsReportReference>(endpoint, session.accessToken);
		const downloadUrl = getFirstDownloadLink(reportReference);
		if (!downloadUrl) {
			throw new Error('GitHub Copilot metrics report did not include a download link.');
		}

		const report = await this.fetchGitHubJson<unknown>(downloadUrl, session.accessToken);
		const now = this.nowProvider();
		const month = getMonthKey(now);
		const tokens = aggregateTokenUsageForMonth(report, month);

		if (tokens.inputTokens === 0 && tokens.outputTokens === 0) {
			throw new Error('GitHub Copilot metrics report did not include current-month token usage.');
		}

		return {
			capturedAt: now.toISOString(),
			month,
			inputTokens: tokens.inputTokens,
			outputTokens: tokens.outputTokens,
			totalTokens: tokens.inputTokens + tokens.outputTokens,
		};
	}

	private getMetricsEndpoint(): string | undefined {
		const organization = this.configurationService.getOfficialMetricsOrganization();
		if (organization) {
			return `https://api.github.com/orgs/${encodeURIComponent(organization)}/copilot/metrics/reports/organization-28-day/latest`;
		}

		const enterprise = this.configurationService.getOfficialMetricsEnterprise();
		if (enterprise) {
			return `https://api.github.com/enterprises/${encodeURIComponent(enterprise)}/copilot/metrics/reports/enterprise-28-day/latest`;
		}

		return undefined;
	}

	private async fetchGitHubJson<T>(url: string, accessToken: string): Promise<T> {
		const response = await this.fetchJson(url, {
			headers: {
				Accept: 'application/vnd.github+json',
				Authorization: `Bearer ${accessToken}`,
				'X-GitHub-Api-Version': '2026-03-10',
			},
		});

		if (!response.ok) {
			throw new Error(`GitHub Copilot metrics request failed with status ${response.status}.`);
		}

		return await response.json() as T;
	}
}

export function aggregateTokenUsageForMonth(report: unknown, month: string): TokenAccumulator {
	return aggregateReportNode(report, month);
}

function aggregateReportNode(node: unknown, month: string): TokenAccumulator {
	if (Array.isArray(node)) {
		return node.reduce<TokenAccumulator>((total, item) => addTokenAccumulators(total, aggregateReportNode(item, month)), {
			inputTokens: 0,
			outputTokens: 0,
		});
	}

	if (!isRecord(node)) {
		return { inputTokens: 0, outputTokens: 0 };
	}

	if (Array.isArray(node.day_totals)) {
		return aggregateReportNode(node.day_totals, month);
	}

	const day = getString(node.day) ?? getString(node.day_partition);
	if (!day?.startsWith(month)) {
		return { inputTokens: 0, outputTokens: 0 };
	}

	return getTokenUsage(node.totals_by_cli);
}

function getTokenUsage(totalsByCli: unknown): TokenAccumulator {
	if (!isRecord(totalsByCli) || !isRecord(totalsByCli.token_usage)) {
		return { inputTokens: 0, outputTokens: 0 };
	}

	return {
		inputTokens: getNumber(totalsByCli.token_usage.prompt_tokens_sum)
			?? getNumber(totalsByCli.token_usage.input_tokens_sum)
			?? 0,
		outputTokens: getNumber(totalsByCli.token_usage.output_tokens_sum) ?? 0,
	};
}

function addTokenAccumulators(left: TokenAccumulator, right: TokenAccumulator): TokenAccumulator {
	return {
		inputTokens: left.inputTokens + right.inputTokens,
		outputTokens: left.outputTokens + right.outputTokens,
	};
}

function getFirstDownloadLink(reportReference: MetricsReportReference): string | undefined {
	if (!Array.isArray(reportReference.download_links)) {
		return undefined;
	}

	return reportReference.download_links.find((link): link is string => typeof link === 'string');
}

function getNumber(value: unknown): number | undefined {
	return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : undefined;
}

function getString(value: unknown): string | undefined {
	return typeof value === 'string' ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}