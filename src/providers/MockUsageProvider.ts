import type { CurrentMonthUsageSnapshot } from '../impact/types';
import { getMonthKey } from '../storage/UsageStore';
import type { UsageProvider } from './UsageProvider';

export class MockUsageProvider implements UsageProvider {
	readonly id = 'mock';
	readonly name = 'Mock Usage Provider';
	readonly isExperimental = false;

	constructor(private readonly nowProvider: () => Date = () => new Date()) {}

	async isAvailable(): Promise<boolean> {
		return true;
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		const totalTokens = 13_610_526;
		const inputTokens = Math.round(totalTokens * 0.65);
		const now = this.nowProvider();

		return {
			capturedAt: now.toISOString(),
			month: getMonthKey(now),
			inputTokens,
			outputTokens: totalTokens - inputTokens,
			totalTokens,
		};
	}
}