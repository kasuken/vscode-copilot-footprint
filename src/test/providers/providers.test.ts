import * as assert from 'assert';

import { ManualUsageProvider } from '../../providers/ManualUsageProvider';
import { MockUsageProvider } from '../../providers/MockUsageProvider';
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
});