import type { CurrentMonthUsageSnapshot, TokenUsage } from './types';

export function createCurrentMonthToDateUsage(
	snapshot: CurrentMonthUsageSnapshot
): TokenUsage {
	return {
		period: 'currentMonthToDate',
		inputTokens: snapshot.inputTokens,
		outputTokens: snapshot.outputTokens,
		totalTokens: snapshot.totalTokens,
	};
}

export function createProjectedEndOfMonthUsage(
	snapshot: CurrentMonthUsageSnapshot,
	now: Date
): TokenUsage {
	const elapsedDays = now.getDate();
	const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
	const projectionFactor = totalDays / elapsedDays;

	return {
		period: 'projectedEndOfMonth',
		inputTokens: Math.round(snapshot.inputTokens * projectionFactor),
		outputTokens: Math.round(snapshot.outputTokens * projectionFactor),
		totalTokens: Math.round(snapshot.totalTokens * projectionFactor),
	};
}