import * as assert from 'assert';

import { defaultAssumptions } from '../../impact/assumptions';
import { calculateImpact } from '../../impact/calculator';
import {
	createCurrentMonthToDateUsage,
	createProjectedEndOfMonthUsage,
} from '../../impact/projection';
import type { CurrentMonthUsageSnapshot } from '../../impact/types';
import { ExportService } from '../../services/ExportService';
import type { ImpactSummary } from '../../services/ImpactService';

const snapshot: CurrentMonthUsageSnapshot = {
	capturedAt: '2026-06-29T10:42:00.000Z',
	month: '2026-06',
	inputTokens: 600_000,
	outputTokens: 400_000,
	totalTokens: 1_000_000,
};

suite('ExportService', () => {
	test('creates a current-month Markdown report with assumptions and disclaimer', () => {
		const summary: ImpactSummary = {
			usage: {
				snapshot,
				providerId: 'mock',
				providerName: 'Mock Usage Provider',
				isExperimental: false,
			},
			assumptions: defaultAssumptions,
			currentMonthToDate: calculateImpact(
				createCurrentMonthToDateUsage(snapshot),
				defaultAssumptions
			),
			projectedEndOfMonth: calculateImpact(
				createProjectedEndOfMonthUsage(snapshot, new Date(2026, 5, 29)),
				defaultAssumptions
			),
			today: undefined,
		};

		const report = new ExportService().createMarkdownReport(summary);

		assert.ok(report.includes('# Copilot Footprint Report'));
		assert.ok(report.includes('This report covers the current Copilot usage month only.'));
		assert.ok(report.includes('Estimated impact based on configurable assumptions.'));
		assert.ok(report.includes('## Current Month To Date'));
		assert.ok(report.includes('Estimated energy: 8.00 kWh'));
		assert.ok(report.includes('Estimated CO2e: 3.80 kg'));
		assert.ok(report.includes('## Projected End Of Month'));
		assert.ok(report.includes('## Assumptions'));
		assert.ok(report.includes('## Disclaimer'));
		assertNoForbiddenScope(report);
	});
});

function assertNoForbiddenScope(report: string): void {
	[
		['Last', '30 Days'],
		['Previous', 'Month'],
		['Projected', 'Year'],
	].map(parts => parts.join(' ')).forEach(forbiddenText => {
		assert.strictEqual(report.includes(forbiddenText), false, `Report includes ${forbiddenText}`);
	});
}