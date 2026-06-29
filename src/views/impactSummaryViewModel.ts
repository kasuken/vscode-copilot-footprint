import {
	formatGrams,
	formatKwh,
	formatLiters,
	formatNumber,
	formatTokens,
	formatTrees,
} from '../impact/formatters';
import type { ImpactEstimate } from '../impact/types';
import type { ImpactSummary } from '../services/ImpactService';

export interface DisplayRow {
	label: string;
	value: string;
}

export interface ImpactDisplaySection {
	title: string;
	currentMonthToDate: string;
	projectedEndOfMonth: string;
	equivalents: string[];
}

export interface ImpactSummaryViewModel {
	disclaimer: string;
	experimentalWarning: string | undefined;
	summaryRows: DisplayRow[];
	impactSections: ImpactDisplaySection[];
	tokenRows: DisplayRow[];
	assumptionRows: DisplayRow[];
	methodology: string[];
}

export const impactDisclaimer = 'Estimated impact based on configurable assumptions.';

export function createImpactSummaryViewModel(summary: ImpactSummary): ImpactSummaryViewModel {
	return {
		disclaimer: impactDisclaimer,
		experimentalWarning: summary.usage.isExperimental
			? 'Experimental usage provider enabled. Results may be incomplete and the provider can fail safely.'
			: undefined,
		summaryRows: [
			{ label: 'Tokens analysed', value: formatTokens(summary.usage.snapshot.totalTokens) },
			{ label: 'Month', value: summary.usage.snapshot.month },
			{ label: 'Data source', value: summary.usage.providerName },
			{ label: 'Impact profile', value: capitalize(summary.assumptions.energy.profile) },
			{ label: 'Carbon intensity', value: `${formatNumber(summary.assumptions.carbon.gCo2ePerKwh)} gCO2e/kWh` },
			{ label: 'Last refresh', value: new Date(summary.usage.snapshot.capturedAt).toLocaleTimeString() },
		],
		impactSections: [
			createImpactSection(
				'Estimated CO2e',
				summary.currentMonthToDate,
				summary.projectedEndOfMonth,
				estimate => `${formatGrams(estimate.carbon.co2eGrams)} CO2e`,
				co2eEquivalents
			),
			createImpactSection(
				'Estimated Water',
				summary.currentMonthToDate,
				summary.projectedEndOfMonth,
				estimate => formatLiters(estimate.water.liters),
				waterEquivalents
			),
			createImpactSection(
				'Estimated Energy',
				summary.currentMonthToDate,
				summary.projectedEndOfMonth,
				estimate => formatKwh(estimate.energy.kwh),
				energyEquivalents
			),
			createImpactSection(
				'Tree Equivalent',
				summary.currentMonthToDate,
				summary.projectedEndOfMonth,
				estimate => formatTrees(estimate.tree.equivalentTrees),
				treeEquivalents
			),
		],
		tokenRows: [
			{ label: 'Input tokens', value: formatTokens(summary.usage.snapshot.inputTokens) },
			{ label: 'Output tokens', value: formatTokens(summary.usage.snapshot.outputTokens) },
			{ label: 'Total tokens', value: formatTokens(summary.usage.snapshot.totalTokens) },
		],
		assumptionRows: [
			{ label: 'Energy', value: `${formatNumber(summary.assumptions.energy.kwhPerMillionTokens)} kWh / 1M tokens` },
			{ label: 'Carbon', value: `${formatNumber(summary.assumptions.carbon.gCo2ePerKwh)} gCO2e / kWh` },
			{ label: 'Water', value: `${formatNumber(summary.assumptions.water.litersPerThousandTokens)} L / 1,000 tokens` },
			{ label: 'Tree', value: `${formatNumber(summary.assumptions.tree.annualAbsorptionKgCo2e)} kg CO2e / year` },
		],
		methodology: [
			'Copilot Footprint estimates impact from current-month token usage.',
			'Energy is calculated by multiplying total tokens by a configurable kWh-per-million-tokens factor. CO2e is calculated by multiplying estimated energy by configurable electricity carbon intensity. Water is estimated using a configurable liters-per-thousand-tokens factor.',
			'Tree equivalent is calculated by comparing estimated CO2e with the configurable annual CO2 absorption of one tree. Projected end-of-month values are calculated from current month-to-date usage and elapsed days in the month.',
			"These values are estimates. The extension does not know GitHub's data center, model runtime, hardware, batching strategy, power usage effectiveness, water usage or grid mix.",
		],
	};
}

function createImpactSection(
	title: string,
	current: ImpactEstimate,
	projected: ImpactEstimate,
	formatValue: (estimate: ImpactEstimate) => string,
	formatEquivalents: (estimate: ImpactEstimate) => string[]
): ImpactDisplaySection {
	return {
		title,
		currentMonthToDate: formatValue(current),
		projectedEndOfMonth: formatValue(projected),
		equivalents: formatEquivalents(current),
	};
}

function co2eEquivalents(estimate: ImpactEstimate): string[] {
	return [
		`${formatNumber(estimate.equivalents.carKm)} km driving`,
		`${formatNumber(estimate.equivalents.trainKm)} km by train`,
		`${formatNumber(estimate.equivalents.flightKm)} km flying`,
		`${formatNumber(estimate.equivalents.kettleBoils)} kettle boils`,
		`${formatNumber(estimate.equivalents.smartphoneCharges)} smartphone charges`,
	];
}

function waterEquivalents(estimate: ImpactEstimate): string[] {
	return [
		`${formatNumber(estimate.equivalents.mugs)} mugs of tea or coffee`,
		`${formatNumber(estimate.equivalents.showerMinutes)} shower minutes`,
		`${formatNumber(estimate.equivalents.washingMachineLoads)} washing machine loads`,
		`${formatNumber(estimate.equivalents.bathtubs)} standard bathtubs`,
		`${formatNumber(estimate.equivalents.dishwasherCycles)} dishwasher cycles`,
	];
}

function energyEquivalents(estimate: ImpactEstimate): string[] {
	return [
		`${formatNumber(estimate.equivalents.ledLightHours)} LED lighting hours`,
		`${formatNumber(estimate.equivalents.laptopHours)} laptop hours`,
		`${formatNumber(estimate.equivalents.smartphoneCharges)} smartphone charges`,
	];
}

function treeEquivalents(estimate: ImpactEstimate): string[] {
	return [
		`${formatNumber(estimate.tree.percentOfAnnualTree)}% of one tree's annual absorption`,
		`Plant ${formatNumber(estimate.tree.treesToOffsetPerYear)} trees to fully offset this per year`,
	];
}

function capitalize(value: string): string {
	return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}