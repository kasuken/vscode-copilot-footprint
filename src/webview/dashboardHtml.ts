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

const disclaimer = 'Estimated impact based on configurable assumptions.';

export function getDashboardHtml(summary: ImpactSummary, nonce: string): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<title>Copilot Footprint</title>
<style nonce="${nonce}">${css}</style>
</head>
<body>
<main class="shell">
<header class="hero">
<div>
<p class="eyebrow">Current month usage</p>
<h1>Copilot Footprint</h1>
<p class="muted">${disclaimer}</p>
</div>
<div class="actions">
<button data-command="refresh">Refresh</button>
<button data-command="manual">Enter usage</button>
<button data-command="export">Export</button>
<button data-command="configure">Configure</button>
</div>
</header>
${summary.usage.isExperimental ? '<section class="warning">Experimental usage provider enabled. Results may be incomplete and the provider can fail safely.</section>' : ''}
<section class="summary-grid">
${summaryCard('Tokens analysed', formatTokens(summary.usage.snapshot.totalTokens))}
${summaryCard('Month', summary.usage.snapshot.month)}
${summaryCard('Data source', summary.usage.providerName)}
${summaryCard('Impact profile', capitalize(summary.assumptions.energy.profile))}
${summaryCard('Carbon intensity', `${formatNumber(summary.assumptions.carbon.gCo2ePerKwh)} gCO2e/kWh`)}
${summaryCard('Last refresh', new Date(summary.usage.snapshot.capturedAt).toLocaleTimeString())}
</section>
<section class="impact-grid">
${impactCard('Estimated CO2e', summary.currentMonthToDate, summary.projectedEndOfMonth, summary.today, estimate => `${formatGrams(estimate.carbon.co2eGrams)} CO2e`, co2eEquivalents)}
${impactCard('Estimated Water', summary.currentMonthToDate, summary.projectedEndOfMonth, summary.today, estimate => formatLiters(estimate.water.liters), waterEquivalents)}
${impactCard('Estimated Energy', summary.currentMonthToDate, summary.projectedEndOfMonth, summary.today, estimate => formatKwh(estimate.energy.kwh), energyEquivalents)}
${impactCard('Tree Equivalent', summary.currentMonthToDate, summary.projectedEndOfMonth, summary.today, estimate => formatTrees(estimate.tree.equivalentTrees), treeEquivalents)}
</section>
<section class="panel two-column">
<div>
<h2>Token Breakdown</h2>
<dl class="facts">
<div><dt>Input tokens</dt><dd>${formatTokens(summary.usage.snapshot.inputTokens)}</dd></div>
<div><dt>Output tokens</dt><dd>${formatTokens(summary.usage.snapshot.outputTokens)}</dd></div>
<div><dt>Total tokens</dt><dd>${formatTokens(summary.usage.snapshot.totalTokens)}</dd></div>
</dl>
</div>
<div>
<h2>Assumptions</h2>
<dl class="facts">
<div><dt>Energy</dt><dd>${formatNumber(summary.assumptions.energy.kwhPerMillionTokens)} kWh / 1M tokens</dd></div>
<div><dt>Carbon</dt><dd>${formatNumber(summary.assumptions.carbon.gCo2ePerKwh)} gCO2e / kWh</dd></div>
<div><dt>Water</dt><dd>${formatNumber(summary.assumptions.water.litersPerThousandTokens)} L / 1,000 tokens</dd></div>
<div><dt>Tree</dt><dd>${formatNumber(summary.assumptions.tree.annualAbsorptionKgCo2e)} kg CO2e / year</dd></div>
</dl>
</div>
</section>
<section class="panel methodology">
<h2>How this is calculated</h2>
<p>Copilot Footprint estimates impact from current-month token usage.</p>
<p>Energy is calculated by multiplying total tokens by a configurable kWh-per-million-tokens factor. CO2e is calculated by multiplying estimated energy by configurable electricity carbon intensity. Water is estimated using a configurable liters-per-thousand-tokens factor.</p>
<p>Tree equivalent is calculated by comparing estimated CO2e with the configurable annual CO2 absorption of one tree. Projected end-of-month values are calculated from current month-to-date usage and elapsed days in the month.</p>
<p>These values are estimates. The extension does not know GitHub's data center, model runtime, hardware, batching strategy, power usage effectiveness, water usage or grid mix.</p>
</section>
</main>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.querySelectorAll('button[data-command]').forEach(button => {
  button.addEventListener('click', () => vscode.postMessage({ command: button.dataset.command }));
});
</script>
</body>
</html>`;
}

function summaryCard(label: string, value: string): string {
	return `<article class="summary-card"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`;
}

function impactCard(
	title: string,
	current: ImpactEstimate,
	projected: ImpactEstimate,
	today: ImpactEstimate | undefined,
	formatValue: (estimate: ImpactEstimate) => string,
	equivalents: (estimate: ImpactEstimate) => string
): string {
	return `<article class="impact-card">
<h2>${escapeHtml(title)}</h2>
<div class="period"><span>Current Month To Date</span><strong>${escapeHtml(formatValue(current))}</strong></div>
<div class="period"><span>Projected End Of Month</span><strong>${escapeHtml(formatValue(projected))}</strong></div>
<div class="period muted-period"><span>Today</span><strong>${today ? escapeHtml(formatValue(today)) : 'Not enough data yet'}</strong></div>
${equivalents(current)}
</article>`;
}

function co2eEquivalents(estimate: ImpactEstimate): string {
	return `<ul class="equivalents">
<li>${escapeHtml(formatNumber(estimate.equivalents.carKm))} km driving</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.trainKm))} km by train</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.flightKm))} km flying</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.kettleBoils))} kettle boils</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.smartphoneCharges))} smartphone charges</li>
</ul>`;
}

function waterEquivalents(estimate: ImpactEstimate): string {
	return `<ul class="equivalents">
<li>${escapeHtml(formatNumber(estimate.equivalents.mugs))} mugs of tea or coffee</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.showerMinutes))} shower minutes</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.washingMachineLoads))} washing machine loads</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.bathtubs))} standard bathtubs</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.dishwasherCycles))} dishwasher cycles</li>
</ul>`;
}

function energyEquivalents(estimate: ImpactEstimate): string {
	return `<ul class="equivalents">
<li>${escapeHtml(formatNumber(estimate.equivalents.ledLightHours))} LED lighting hours</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.laptopHours))} laptop hours</li>
<li>${escapeHtml(formatNumber(estimate.equivalents.smartphoneCharges))} smartphone charges</li>
</ul>`;
}

function treeEquivalents(estimate: ImpactEstimate): string {
	return `<ul class="equivalents">
<li>${escapeHtml(formatNumber(estimate.tree.percentOfAnnualTree))}% of one tree's annual absorption</li>
<li>Plant ${escapeHtml(formatNumber(estimate.tree.treesToOffsetPerYear))} trees to fully offset this per year</li>
</ul>`;
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
}

function capitalize(value: string): string {
	return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

const css = `
:root { color: var(--vscode-foreground); background: var(--vscode-editor-background); }
body { margin: 0; font-family: var(--vscode-font-family); color: var(--vscode-foreground); background: var(--vscode-editor-background); }
button { color: var(--vscode-button-foreground); background: var(--vscode-button-background); border: 0; border-radius: 4px; padding: 7px 10px; cursor: pointer; }
button:hover { background: var(--vscode-button-hoverBackground); }
.shell { max-width: 1180px; margin: 0 auto; padding: 28px; }
.hero { display: flex; justify-content: space-between; gap: 20px; align-items: flex-start; margin-bottom: 20px; }
.hero h1 { margin: 0; font-size: 32px; line-height: 1.1; }
.eyebrow { margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0; color: var(--vscode-descriptionForeground); font-size: 11px; }
.muted { color: var(--vscode-descriptionForeground); }
.actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
.warning { border: 1px solid var(--vscode-inputValidation-warningBorder); background: var(--vscode-inputValidation-warningBackground); padding: 10px 12px; margin-bottom: 16px; }
.summary-grid, .impact-grid { display: grid; gap: 12px; }
.summary-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 18px; }
.impact-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.summary-card, .impact-card, .panel { background: var(--vscode-editorWidget-background); border: 1px solid var(--vscode-panel-border); border-radius: 6px; }
.summary-card { padding: 12px; display: grid; gap: 4px; }
.summary-card span, .period span, dt { color: var(--vscode-descriptionForeground); font-size: 12px; }
.summary-card strong { font-size: 16px; }
.impact-card { padding: 16px; }
.impact-card h2, .panel h2 { margin: 0 0 14px; font-size: 18px; }
.period { display: grid; gap: 4px; margin-bottom: 12px; }
.period strong { font-size: 24px; line-height: 1.15; }
.muted-period strong { color: var(--vscode-descriptionForeground); font-size: 15px; }
.equivalents { margin: 14px 0 0; padding: 0; list-style: none; display: grid; gap: 7px; color: var(--vscode-descriptionForeground); }
.panel { margin-top: 14px; padding: 16px; }
.two-column { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.facts { display: grid; gap: 9px; margin: 0; }
.facts div { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 7px; }
.facts dd { margin: 0; text-align: right; }
.methodology p { max-width: 900px; color: var(--vscode-descriptionForeground); }
@media (max-width: 780px) { .shell { padding: 18px; } .hero, .two-column { display: block; } .actions { justify-content: flex-start; margin-top: 14px; } .summary-grid, .impact-grid { grid-template-columns: 1fr; } }
`;