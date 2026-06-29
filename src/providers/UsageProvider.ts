import type { CurrentMonthUsageSnapshot } from '../impact/types';

export interface UsageProvider {
	readonly id: string;
	readonly name: string;
	readonly isExperimental: boolean;

	isAvailable(): Promise<boolean>;

	getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot>;
}