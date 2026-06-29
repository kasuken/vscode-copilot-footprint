import { calculateImpact } from '../impact/calculator';
import {
	createCurrentMonthToDateUsage,
	createProjectedEndOfMonthUsage,
	createTodayUsage,
} from '../impact/projection';
import type { ImpactAssumptions, ImpactEstimate } from '../impact/types';
import type { UsageStore } from '../storage/UsageStore';
import type { CurrentMonthUsageResult } from './UsageService';

export interface ImpactSummary {
	usage: CurrentMonthUsageResult;
	assumptions: ImpactAssumptions;
	currentMonthToDate: ImpactEstimate;
	projectedEndOfMonth: ImpactEstimate;
	today: ImpactEstimate | undefined;
}

export class ImpactService {
	constructor(
		private readonly usageStore: UsageStore,
		private readonly nowProvider: () => Date = () => new Date()
	) {}

	createImpactSummary(
		usage: CurrentMonthUsageResult,
		assumptions: ImpactAssumptions
	): ImpactSummary {
		const snapshot = usage.snapshot;
		const todayUsage = createTodayUsage(
			snapshot,
			this.usageStore.getPreviousDailySnapshot(snapshot)
		);

		return {
			usage,
			assumptions,
			currentMonthToDate: calculateImpact(createCurrentMonthToDateUsage(snapshot), assumptions),
			projectedEndOfMonth: calculateImpact(
				createProjectedEndOfMonthUsage(snapshot, this.nowProvider()),
				assumptions
			),
			today: todayUsage ? calculateImpact(todayUsage, assumptions) : undefined,
		};
	}
}