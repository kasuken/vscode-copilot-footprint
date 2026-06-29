import type { CurrentMonthUsageSnapshot } from '../impact/types';
import { getMonthKey, type ManualUsageData } from '../storage/UsageStore';
import type { UsageProvider } from './UsageProvider';

export class ManualUsageProvider implements UsageProvider {
	readonly id = 'manual';
	readonly name = 'Manual';
	readonly isExperimental = false;

	constructor(
		private readonly getManualUsage: () => ManualUsageData | undefined,
		private readonly nowProvider: () => Date = () => new Date()
	) {}

	async isAvailable(): Promise<boolean> {
		return this.getManualUsage() !== undefined;
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		const manualUsage = this.getManualUsage();
		if (!manualUsage) {
			throw new Error('Manual usage is not available for the current month.');
		}

		const now = this.nowProvider();
		return {
			capturedAt: now.toISOString(),
			month: getMonthKey(now),
			inputTokens: manualUsage.inputTokens,
			outputTokens: manualUsage.outputTokens,
			totalTokens: manualUsage.totalTokens,
		};
	}
}