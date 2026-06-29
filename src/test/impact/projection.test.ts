import * as assert from 'assert';

import {
	createCurrentMonthToDateUsage,
	createProjectedEndOfMonthUsage,
	createTodayUsage,
} from '../../impact/projection';
import type { CurrentMonthUsageSnapshot } from '../../impact/types';

const snapshot: CurrentMonthUsageSnapshot = {
	capturedAt: '2026-06-12T10:42:00.000Z',
	month: '2026-06',
	inputTokens: 600,
	outputTokens: 400,
	totalTokens: 1_000,
};

suite('Impact projection', () => {
	test('creates current-month-to-date usage from a snapshot', () => {
		assert.deepStrictEqual(createCurrentMonthToDateUsage(snapshot), {
			period: 'currentMonthToDate',
			inputTokens: 600,
			outputTokens: 400,
			totalTokens: 1_000,
		});
	});

	test('projects end-of-month usage from elapsed days in a 30-day month', () => {
		assert.deepStrictEqual(createProjectedEndOfMonthUsage(snapshot, new Date(2026, 5, 12)), {
			period: 'projectedEndOfMonth',
			inputTokens: 1_500,
			outputTokens: 1_000,
			totalTokens: 2_500,
		});
	});

	test('does not inflate projection on the last day of the month', () => {
		assert.deepStrictEqual(createProjectedEndOfMonthUsage(snapshot, new Date(2026, 5, 30)), {
			period: 'projectedEndOfMonth',
			inputTokens: 600,
			outputTokens: 400,
			totalTokens: 1_000,
		});
	});

	test('projects from the first day of a 31-day month', () => {
		assert.deepStrictEqual(createProjectedEndOfMonthUsage(snapshot, new Date(2026, 0, 1)), {
			period: 'projectedEndOfMonth',
			inputTokens: 18_600,
			outputTokens: 12_400,
			totalTokens: 31_000,
		});
	});

	test('uses leap-year February day counts', () => {
		const februarySnapshot: CurrentMonthUsageSnapshot = {
			capturedAt: '2024-02-15T10:42:00.000Z',
			month: '2024-02',
			inputTokens: 900,
			outputTokens: 600,
			totalTokens: 1_500,
		};

		assert.deepStrictEqual(createProjectedEndOfMonthUsage(februarySnapshot, new Date(2024, 1, 15)), {
			period: 'projectedEndOfMonth',
			inputTokens: 1_740,
			outputTokens: 1_160,
			totalTokens: 2_900,
		});
	});

	test('returns today usage from a previous daily snapshot', () => {
		const latestSnapshot: CurrentMonthUsageSnapshot = {
			capturedAt: '2026-06-29T10:42:00.000Z',
			month: '2026-06',
			inputTokens: 1_200,
			outputTokens: 800,
			totalTokens: 2_000,
		};
		const previousSnapshot: CurrentMonthUsageSnapshot = {
			capturedAt: '2026-06-28T10:42:00.000Z',
			month: '2026-06',
			inputTokens: 1_000,
			outputTokens: 700,
			totalTokens: 1_700,
		};

		assert.deepStrictEqual(createTodayUsage(latestSnapshot, previousSnapshot), {
			period: 'today',
			inputTokens: 200,
			outputTokens: 100,
			totalTokens: 300,
		});
	});

	test('does not create today usage without a previous daily snapshot', () => {
		assert.strictEqual(createTodayUsage(snapshot, undefined), undefined);
	});

	test('does not create today usage from a same-day or different-month snapshot', () => {
		assert.strictEqual(createTodayUsage(snapshot, {
			...snapshot,
			capturedAt: '2026-06-12T08:00:00.000Z',
		}), undefined);

		assert.strictEqual(createTodayUsage(snapshot, {
			...snapshot,
			capturedAt: '2026-05-31T08:00:00.000Z',
			month: '2026-05',
		}), undefined);
	});

	test('does not create today usage when snapshot totals decrease', () => {
		assert.strictEqual(createTodayUsage(snapshot, {
			capturedAt: '2026-06-11T08:00:00.000Z',
			month: '2026-06',
			inputTokens: 700,
			outputTokens: 300,
			totalTokens: 1_000,
		}), undefined);
	});
});