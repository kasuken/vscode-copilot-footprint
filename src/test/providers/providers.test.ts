import * as assert from 'assert';

import { extractTokenUsageFromInternalCopilotData } from '../../providers/ExperimentalInternalCopilotProvider';
import { ManualUsageProvider } from '../../providers/ManualUsageProvider';
import { MockUsageProvider } from '../../providers/MockUsageProvider';
import { aggregateTokenUsageForMonth } from '../../providers/OfficialCopilotMetricsProvider';
import { UsageStore } from '../../storage/UsageStore';
import { InMemoryMemento } from '../support/InMemoryMemento';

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

	test('experimental internal provider extracts token usage when present', () => {
		const tokens = extractTokenUsageFromInternalCopilotData({
			login: 'octocat',
			quota_snapshots: {
				premium_interactions: {
					quota_id: 'premium_interactions',
					entitlement: 300,
					quota_remaining: 250,
				},
			},
			usage: {
				token_usage: {
					prompt_tokens_sum: 1_500,
					output_tokens_sum: 500,
				},
			},
		});

		assert.deepStrictEqual(tokens, {
			inputTokens: 1_500,
			outputTokens: 500,
		});
	});

	test('experimental internal provider estimates token-equivalent usage from AI credits', () => {
		const tokens = extractTokenUsageFromInternalCopilotData({
			login: 'octocat',
			quota_snapshots: {
				premium_interactions: {
					quota_id: 'premium_interactions',
					entitlement: 300,
					quota_remaining: 250,
					remaining: 250,
				},
			},
		}, 10_000);

		assert.deepStrictEqual(tokens, {
			inputTokens: 500_000,
			outputTokens: 0,
		});
	});

	test('experimental internal provider includes overage AI credits in token-equivalent usage', () => {
		const tokens = extractTokenUsageFromInternalCopilotData({
			quota_snapshots: {
				premium_interactions: {
					quota_id: 'premium_interactions',
					entitlement: 300,
					quota_remaining: 0,
					remaining: -25,
				},
			},
		}, 1_000);

		assert.deepStrictEqual(tokens, {
			inputTokens: 325_000,
			outputTokens: 0,
		});
	});
});