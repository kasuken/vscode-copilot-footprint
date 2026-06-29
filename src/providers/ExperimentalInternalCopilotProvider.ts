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
	statusText: string;
	json(): Promise<unknown>;
}

interface TokenAccumulator {
	inputTokens: number;
	outputTokens: number;
}

interface QuotaUsageEstimate {
	usedCredits: number;
}

type GetSession = () => Thenable<GitHubSession | undefined>;
type FetchJson = (url: string, init?: RequestInit) => Promise<FetchResponse>;

const endpoint = 'https://api.github.com/copilot_internal/user';

export class ExperimentalInternalCopilotProvider implements UsageProvider {
	readonly id = 'experimentalInternal';
	readonly name = 'Experimental Copilot Internal Endpoint';
	readonly isExperimental = true;

	constructor(
		private readonly configurationService: ConfigurationService,
		private readonly nowProvider: () => Date = () => new Date(),
		private readonly getSession: GetSession = () => vscode.authentication.getSession(
			'github',
			['user:email'],
			{ createIfNone: true }
		),
		private readonly fetchJson: FetchJson = (url, init) => fetch(url, init)
	) {}

	async isAvailable(): Promise<boolean> {
		return this.configurationService.isExperimentalInternalEndpointEnabled();
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		const session = await this.getSession();
		if (!session) {
			throw new Error('GitHub authentication is unavailable.');
		}

		const response = await this.fetchJson(endpoint, {
			headers: {
				Accept: 'application/json',
				Authorization: `Bearer ${session.accessToken}`,
				'User-Agent': 'VSCode-Copilot-Footprint',
			},
		});

		if (!response.ok) {
			throw new Error(`GitHub Copilot internal endpoint returned ${response.status}: ${response.statusText}`);
		}

		const tokens = extractTokenUsageFromInternalCopilotData(
			await response.json(),
			this.configurationService.getInternalEndpointTokensPerAiCredit()
		);
		if (!tokens) {
			throw new Error('GitHub Copilot internal endpoint did not include token or AI credit usage.');
		}

		const now = this.nowProvider();
		return {
			capturedAt: now.toISOString(),
			month: getMonthKey(now),
			inputTokens: tokens.inputTokens,
			outputTokens: tokens.outputTokens,
			totalTokens: tokens.inputTokens + tokens.outputTokens,
		};
	}
}

export function extractTokenUsageFromInternalCopilotData(
	data: unknown,
	tokensPerAiCredit = 50_000
): TokenAccumulator | undefined {
	const tokens = aggregateTokenUsage(data);
	if (tokens.inputTokens > 0 || tokens.outputTokens > 0) {
		return tokens;
	}

	const quotaUsage = extractPremiumInteractionsUsage(data);
	if (!quotaUsage || !Number.isFinite(tokensPerAiCredit) || tokensPerAiCredit <= 0) {
		return undefined;
	}

	return {
		inputTokens: Math.round(quotaUsage.usedCredits * tokensPerAiCredit),
		outputTokens: 0,
	};
}

function aggregateTokenUsage(value: unknown): TokenAccumulator {
	if (Array.isArray(value)) {
		return value.reduce<TokenAccumulator>((total, item) => addTokenAccumulators(total, aggregateTokenUsage(item)), {
			inputTokens: 0,
			outputTokens: 0,
		});
	}

	if (!isRecord(value)) {
		return { inputTokens: 0, outputTokens: 0 };
	}

	const ownTokenUsage = getTokenUsage(value.token_usage);
	const childTokenUsage = Object.entries(value)
		.filter(([key]) => key !== 'token_usage')
		.reduce<TokenAccumulator>((total, [, child]) => addTokenAccumulators(total, aggregateTokenUsage(child)), {
			inputTokens: 0,
			outputTokens: 0,
		});

	return addTokenAccumulators(ownTokenUsage, childTokenUsage);
}

function getTokenUsage(value: unknown): TokenAccumulator {
	if (!isRecord(value)) {
		return { inputTokens: 0, outputTokens: 0 };
	}

	return {
		inputTokens: getNumber(value.prompt_tokens_sum) ?? getNumber(value.input_tokens_sum) ?? 0,
		outputTokens: getNumber(value.output_tokens_sum) ?? 0,
	};
}

function extractPremiumInteractionsUsage(data: unknown): QuotaUsageEstimate | undefined {
	if (!isRecord(data) || !isRecord(data.quota_snapshots)) {
		return undefined;
	}

	const quota = Object.values(data.quota_snapshots)
		.find(value => isRecord(value) && value.quota_id === 'premium_interactions');
	if (!isRecord(quota) || quota.unlimited === true) {
		return undefined;
	}

	const entitlement = getNumber(quota.entitlement);
	const quotaRemaining = getNumber(quota.quota_remaining);
	if (entitlement === undefined || quotaRemaining === undefined) {
		return undefined;
	}

	const remaining = getNumber(quota.remaining);
	const usedCredits = remaining !== undefined && remaining < 0
		? entitlement + Math.abs(remaining)
		: entitlement - quotaRemaining;

	return usedCredits > 0 ? { usedCredits } : undefined;
}

function getNumber(value: unknown): number | undefined {
	return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function addTokenAccumulators(left: TokenAccumulator, right: TokenAccumulator): TokenAccumulator {
	return {
		inputTokens: left.inputTokens + right.inputTokens,
		outputTokens: left.outputTokens + right.outputTokens,
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}