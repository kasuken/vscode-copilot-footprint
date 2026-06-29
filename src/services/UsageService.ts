import type { CurrentMonthUsageSnapshot } from '../impact/types';
import type { UsageProvider } from '../providers/UsageProvider';
import type { UsageStore } from '../storage/UsageStore';

export interface CurrentMonthUsageResult {
	snapshot: CurrentMonthUsageSnapshot;
	providerId: string;
	providerName: string;
	isExperimental: boolean;
}

export class UsageService {
	private latestResult: CurrentMonthUsageResult | undefined;

	constructor(
		private readonly providers: readonly UsageProvider[],
		private readonly usageStore: UsageStore
	) {}

	async refreshCurrentMonthUsage(): Promise<CurrentMonthUsageResult | undefined> {
		for (const provider of this.providers) {
			const result = await this.tryGetUsage(provider);
			if (result) {
				await this.usageStore.addSnapshot(result.snapshot);
				this.latestResult = result;
				return result;
			}
		}

		return undefined;
	}

	getLatestUsageResult(): CurrentMonthUsageResult | undefined {
		return this.latestResult;
	}

	private async tryGetUsage(provider: UsageProvider): Promise<CurrentMonthUsageResult | undefined> {
		try {
			if (!(await provider.isAvailable())) {
				return undefined;
			}

			return {
				snapshot: await provider.getCurrentMonthUsage(),
				providerId: provider.id,
				providerName: provider.name,
				isExperimental: provider.isExperimental,
			};
		} catch {
			return undefined;
		}
	}
}