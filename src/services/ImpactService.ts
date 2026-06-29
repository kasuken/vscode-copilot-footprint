import { calculateImpact } from '../impact/calculator';
import {
	createCurrentMonthToDateUsage,
	createProjectedEndOfMonthUsage,
} from '../impact/projection';
import type { ImpactAssumptions, ImpactEstimate } from '../impact/types';
import type { CurrentMonthUsageResult } from './UsageService';

export interface ImpactSummary {
	usage: CurrentMonthUsageResult;
	assumptions: ImpactAssumptions;
	currentMonthToDate: ImpactEstimate;
	projectedEndOfMonth: ImpactEstimate;
}

export class ImpactService {
	constructor(private readonly nowProvider: () => Date = () => new Date()) {}

	createImpactSummary(
		usage: CurrentMonthUsageResult,
		assumptions: ImpactAssumptions
	): ImpactSummary {
		const snapshot = usage.snapshot;

		return {
			usage,
			assumptions,
			currentMonthToDate: calculateImpact(createCurrentMonthToDateUsage(snapshot), assumptions),
			projectedEndOfMonth: calculateImpact(
				createProjectedEndOfMonthUsage(snapshot, this.nowProvider()),
				assumptions
			),
		};
	}
}