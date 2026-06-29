import * as assert from 'assert';

import type { CurrentMonthUsageSnapshot } from '../../impact/types';
import type { UsageProvider } from '../../providers/UsageProvider';
import { UsageService } from '../../services/UsageService';
import { UsageStore } from '../../storage/UsageStore';
import { InMemoryMemento } from '../support/InMemoryMemento';

const snapshot: CurrentMonthUsageSnapshot = {
	capturedAt: '2026-06-29T10:42:00.000Z',
	month: '2026-06',
	inputTokens: 120,
	outputTokens: 80,
	totalTokens: 200,
};

suite('UsageService', () => {
	test('selects the first available provider and stores its snapshot', async () => {
		const usageStore = new UsageStore(new InMemoryMemento(), () => new Date(2026, 5, 29));
		const service = new UsageService([
			createProvider('manual', false, snapshot),
			createProvider('mock', true, snapshot),
		], usageStore);

		const result = await service.refreshCurrentMonthUsage();

		assert.strictEqual(result?.providerId, 'mock');
		assert.deepStrictEqual(result?.snapshot, snapshot);
		assert.deepStrictEqual(usageStore.getLatestSnapshot(), snapshot);
	});

	test('falls back when an available provider throws', async () => {
		const usageStore = new UsageStore(new InMemoryMemento(), () => new Date(2026, 5, 29));
		const service = new UsageService([
			createThrowingProvider('manual'),
			createProvider('mock', true, snapshot),
		], usageStore);

		const result = await service.refreshCurrentMonthUsage();

		assert.strictEqual(result?.providerId, 'mock');
		assert.strictEqual(service.getLatestUsageResult()?.providerName, 'mock provider');
	});

	test('returns undefined when no provider is available', async () => {
		const usageStore = new UsageStore(new InMemoryMemento(), () => new Date(2026, 5, 29));
		const service = new UsageService([
			createProvider('manual', false, snapshot),
		], usageStore);

		assert.strictEqual(await service.refreshCurrentMonthUsage(), undefined);
		assert.strictEqual(service.getLatestUsageResult(), undefined);
	});
});

function createProvider(
	id: string,
	available: boolean,
	providerSnapshot: CurrentMonthUsageSnapshot
): UsageProvider {
	return {
		id,
		name: `${id} provider`,
		isExperimental: false,
		async isAvailable() {
			return available;
		},
		async getCurrentMonthUsage() {
			return providerSnapshot;
		},
	};
}

function createThrowingProvider(id: string): UsageProvider {
	return {
		id,
		name: `${id} provider`,
		isExperimental: false,
		async isAvailable() {
			return true;
		},
		async getCurrentMonthUsage() {
			throw new Error('Provider failed.');
		},
	};
}