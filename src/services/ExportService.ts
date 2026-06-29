import {
	formatGrams,
	formatKwh,
	formatLiters,
	formatNumber,
	formatTokens,
	formatTrees,
} from '../impact/formatters';
import type { ImpactSummary } from './ImpactService';

const disclaimer = 'Estimated impact based on configurable assumptions.';

export class ExportService {
	createMarkdownReport(summary: ImpactSummary): string {
		const current = summary.currentMonthToDate;
		const projected = summary.projectedEndOfMonth;
		const assumptions = summary.assumptions;

		return `# Copilot Footprint Report

Generated: ${new Date().toLocaleString()}

## Scope

This report covers the current Copilot usage month only.

${disclaimer}

## Summary

Data source: ${summary.usage.providerName}
Month: ${summary.usage.snapshot.month}
Impact profile: ${capitalize(assumptions.energy.profile)}
Carbon intensity: ${formatNumber(assumptions.carbon.gCo2ePerKwh)} gCO2e/kWh

## Current Month To Date

Tokens: ${formatTokens(current.tokens.totalTokens)}
Estimated energy: ${formatKwh(current.energy.kwh)}
Estimated CO2e: ${formatGrams(current.carbon.co2eGrams)}
Estimated water: ${formatLiters(current.water.liters)}
Tree equivalent: ${formatTrees(current.tree.equivalentTrees)}

## Projected End Of Month

Tokens: ${formatTokens(projected.tokens.totalTokens)}
Estimated energy: ${formatKwh(projected.energy.kwh)}
Estimated CO2e: ${formatGrams(projected.carbon.co2eGrams)}
Estimated water: ${formatLiters(projected.water.liters)}
Tree equivalent: ${formatTrees(projected.tree.equivalentTrees)}

## CO2e Equivalents

Current month to date:

- ${formatNumber(current.equivalents.carKm)} km driving
- ${formatNumber(current.equivalents.trainKm)} km by train
- ${formatNumber(current.equivalents.flightKm)} km flying
- ${formatNumber(current.equivalents.kettleBoils)} kettle boils
- ${formatNumber(current.equivalents.smartphoneCharges)} smartphone charges
- ${formatNumber(current.equivalents.ledLightHours)} hours of LED lighting

## Water Equivalents

Current month to date:

- ${formatNumber(current.equivalents.mugs)} mugs of tea or coffee
- ${formatNumber(current.equivalents.showerMinutes)} shower minutes
- ${formatNumber(current.equivalents.washingMachineLoads)} washing machine loads
- ${formatNumber(current.equivalents.bathtubs)} standard bathtubs
- ${formatNumber(current.equivalents.dishwasherCycles)} dishwasher cycles
- ${formatNumber(current.equivalents.drinkingWaterDays)} days of drinking water

## Assumptions

- Energy profile: ${capitalize(assumptions.energy.profile)}
- Energy estimate: ${formatNumber(assumptions.energy.kwhPerMillionTokens)} kWh per 1M tokens
- Carbon intensity: ${formatNumber(assumptions.carbon.gCo2ePerKwh)} gCO2e/kWh
- Water estimate: ${formatNumber(assumptions.water.litersPerThousandTokens)} L per 1,000 tokens
- Annual tree absorption: ${formatNumber(assumptions.tree.annualAbsorptionKgCo2e)} kg CO2e per tree per year

## Methodology

Copilot Footprint estimates impact from current-month token usage.

Energy is calculated by multiplying total tokens by a configurable kWh-per-million-tokens factor.

CO2e is calculated by multiplying estimated energy by configurable electricity carbon intensity.

Water is estimated using a configurable liters-per-thousand-tokens factor.

Tree equivalent is calculated by comparing estimated CO2e with the configurable annual CO2 absorption of one tree.

Projected end-of-month values are calculated from current month-to-date usage and elapsed days in the month.

## Disclaimer

This report contains estimates based on configurable assumptions.

It does not represent compliance-grade emissions data or measured GitHub infrastructure values.

The extension does not know GitHub's data center, model runtime, hardware, batching strategy, power usage effectiveness, water usage or grid mix.
`;
	}
}

function capitalize(value: string): string {
	return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}