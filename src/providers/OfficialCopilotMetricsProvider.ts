import type { CurrentMonthUsageSnapshot } from '../impact/types';
import type { UsageProvider } from './UsageProvider';

export class OfficialCopilotMetricsProvider implements UsageProvider {
	readonly id = 'official';
	readonly name = 'GitHub Copilot Metrics';
	readonly isExperimental = false;

	async isAvailable(): Promise<boolean> {
		return false;
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		throw new Error('GitHub Copilot metrics provider is not implemented yet.');
	}
}