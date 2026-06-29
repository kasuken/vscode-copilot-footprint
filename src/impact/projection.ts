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

export function createTodayUsage(
	latestSnapshot: CurrentMonthUsageSnapshot,
	previousDailySnapshot: CurrentMonthUsageSnapshot | undefined
): TokenUsage | undefined {
	if (!previousDailySnapshot) {
		return undefined;
	}

	if (latestSnapshot.month !== previousDailySnapshot.month) {
		return undefined;
	}

	const latestDay = latestSnapshot.capturedAt.slice(0, 10);
	const previousDay = previousDailySnapshot.capturedAt.slice(0, 10);
	if (previousDay >= latestDay) {
		return undefined;
	}

	const inputTokens = latestSnapshot.inputTokens - previousDailySnapshot.inputTokens;
	const outputTokens = latestSnapshot.outputTokens - previousDailySnapshot.outputTokens;
	const totalTokens = latestSnapshot.totalTokens - previousDailySnapshot.totalTokens;

	if (inputTokens < 0 || outputTokens < 0 || totalTokens < 0) {
		return undefined;
	}

	return {
		period: 'today',
		inputTokens,
		outputTokens,
		totalTokens,
	};
}