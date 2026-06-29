import type { ImpactSummary } from '../services/ImpactService';
import type { DisplayRow, ImpactDisplaySection } from '../views/impactSummaryViewModel';
import { createImpactSummaryViewModel } from '../views/impactSummaryViewModel';

export function getDashboardHtml(summary: ImpactSummary, nonce: string): string {
	const viewModel = createImpactSummaryViewModel(summary);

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
<div class="hero-text">
<p class="eyebrow">Environmental Report // Current Month</p>
<h1>Copilot Footprint</h1>
<p class="muted">${escapeHtml(viewModel.disclaimer)}</p>
</div>
<div class="actions">
<button data-command="refresh">Refresh</button>
<button data-command="manual">Enter usage</button>
<button data-command="export">Export</button>
<button data-command="configure">Settings</button>
</div>
</header>
${viewModel.experimentalWarning ? `<section class="warning">⚠ ${escapeHtml(viewModel.experimentalWarning)}</section>` : ''}

<div class="content-grid">
  <aside class="summary-column">
  ${viewModel.summaryRows.map(summaryCard).join('')}
  </aside>

  <div class="main-column">
    <section class="impact-grid">
    ${viewModel.impactSections.map(impactCard).join('')}
    </section>
  </div>
</div>

<section class="meta-panels">
  <div class="panel">
  <h2>Token Breakdown</h2>
  <dl class="facts">
  ${viewModel.tokenRows.map(factRow).join('')}
  </dl>
  </div>
  <div class="panel">
  <h2>Assumptions</h2>
  <dl class="facts">
  ${viewModel.assumptionRows.map(factRow).join('')}
  </dl>
  </div>
  <div class="panel methodology">
  <h2>Methodology</h2>
  ${viewModel.methodology.map(line => `<p>${escapeHtml(line)}</p>`).join('')}
  </div>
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

function summaryCard(row: DisplayRow): string {
	return `<article class="summary-card"><span>${escapeHtml(row.label)}</span><strong>${escapeHtml(row.value)}</strong></article>`;
}

function impactCard(section: ImpactDisplaySection): string {
	return `<article class="impact-card">
<h2>${escapeHtml(section.title)}</h2>
<div class="period-group">
<div class="period"><span>Current Month To Date</span><strong>${escapeHtml(section.currentMonthToDate)}</strong></div>
<div class="period"><span>Projected End Of Month</span><strong>${escapeHtml(section.projectedEndOfMonth)}</strong></div>
</div>
${equivalents(section.equivalents)}
</article>`;
}

function factRow(row: DisplayRow): string {
	return `<div><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd></div>`;
}

function equivalents(values: string[]): string {
	return `<ul class="equivalents">${values.map(value => `<li>${escapeHtml(value)}</li>`).join('')}</ul>`;
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
}

const css = `
:root {
  --primary-font: var(--vscode-font-family), 'Helvetica Neue', Helvetica, Arial, sans-serif;
  --data-font: 'Consolas', 'Courier New', monospace;
  --editorial-font: 'Georgia', 'Times New Roman', serif;
  --bg: var(--vscode-editor-background);
  --fg: var(--vscode-foreground);
  --border: var(--vscode-widget-border, var(--vscode-focusBorder, var(--vscode-foreground)));
}

body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--primary-font);
  line-height: 1.5;
  background-image: 
    linear-gradient(rgba(128, 128, 128, 0.1) 1px, transparent 1px), 
    linear-gradient(90deg, rgba(128, 128, 128, 0.1) 1px, transparent 1px);
  background-size: 40px 40px;
  background-position: center top;
}

.shell {
  max-width: 1200px;
  margin: 40px auto;
  background: var(--bg);
  border: 4px solid var(--fg);
  box-shadow: 12px 12px 0 var(--fg);
  position: relative;
  overflow: hidden;
}

.shell::before {
  content: "FOOTPRINT";
  position: absolute;
  top: -15px;
  right: -20px;
  font-family: var(--data-font);
  font-size: 140px;
  font-weight: 900;
  color: var(--fg);
  opacity: 0.03;
  pointer-events: none;
  z-index: 0;
}

.hero {
  border-bottom: 4px solid var(--fg);
  padding: 40px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  background: linear-gradient(135deg, var(--bg) 0%, transparent 100%);
  position: relative;
  z-index: 1;
}

.hero-text .eyebrow {
  font-family: var(--data-font);
  text-transform: uppercase;
  font-size: 14px;
  letter-spacing: 2px;
  margin: 0 0 10px;
}

.hero-text h1 {
  font-family: var(--editorial-font);
  font-size: 64px;
  font-weight: normal;
  font-style: italic;
  margin: 0 0 10px;
  line-height: 1;
}

.hero-text .muted {
  font-family: var(--data-font);
  font-size: 12px;
  opacity: 0.7;
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

button {
  font-family: var(--data-font);
  font-size: 14px;
  text-transform: uppercase;
  background: var(--fg);
  color: var(--bg);
  border: 2px solid var(--fg);
  padding: 12px 24px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s ease;
}

button:hover {
  background: var(--bg);
  color: var(--fg);
  box-shadow: 4px 4px 0 var(--fg);
  transform: translate(-4px, -4px);
}

.warning {
  background: var(--fg);
  color: var(--bg);
  padding: 12px 40px;
  font-family: var(--data-font);
  font-weight: bold;
  text-transform: uppercase;
  border-bottom: 4px solid var(--fg);
}

.content-grid {
  display: grid;
  grid-template-columns: 350px 1fr;
}

.summary-column {
  border-right: 4px solid var(--fg);
  display: grid;
  grid-auto-rows: min-content;
  background: var(--vscode-editorWidget-background);
}

.summary-card {
  padding: 30px;
  border-bottom: 2px solid var(--fg);
}

.summary-card:last-child {
  border-bottom: none;
}

.summary-card span {
  display: block;
  font-family: var(--data-font);
  font-size: 12px;
  text-transform: uppercase;
  margin-bottom: 8px;
  opacity: 0.8;
}

.summary-card strong {
  display: block;
  font-family: var(--primary-font);
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
}

.impact-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.impact-card {
  border-bottom: 4px solid var(--fg);
  border-right: 4px solid var(--fg);
  padding: 40px;
  display: flex;
  flex-direction: column;
  position: relative;
  transition: background 0.3s ease;
  background: var(--vscode-editorWidget-background);
}

.impact-card:nth-child(2n) {
  border-right: none;
}

.impact-card:hover {
  background: var(--vscode-list-hoverBackground, rgba(128, 128, 128, 0.05));
}

.impact-card h2 {
  font-family: var(--editorial-font);
  font-size: 32px;
  font-weight: normal;
  font-style: italic;
  margin: 0 0 30px;
}

.period-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 30px;
}

.period {
  display: flex;
  flex-direction: column;
}

.period span {
  font-family: var(--data-font);
  font-size: 11px;
  text-transform: uppercase;
  margin-bottom: 10px;
  opacity: 0.7;
}

.period strong {
  font-family: var(--primary-font);
  font-size: 28px;
  font-weight: 900;
  letter-spacing: -1px;
}

.equivalents {
  margin: auto 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--data-font);
  font-size: 13px;
  opacity: 0.8;
  line-height: 1.8;
}

.equivalents li::before {
  content: '→';
  margin-right: 8px;
}

.meta-panels {
  display: grid;
  grid-template-columns: 1fr 1fr 2fr;
  border-top: 4px solid var(--fg);
  background: var(--vscode-editorWidget-background);
}

.panel {
  padding: 40px;
  border-right: 4px solid var(--fg);
}

.panel:last-child {
  border-right: none;
}

.panel h2 {
  font-family: var(--data-font);
  font-size: 16px;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin: 0 0 20px;
}

.facts {
  margin: 0;
  padding: 0;
}

.facts div {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px dashed var(--fg);
  padding: 12px 0;
  font-family: var(--data-font);
  font-size: 13px;
}

.facts div:last-child {
  border-bottom: none;
}

.facts dt {
  opacity: 0.7;
}

.facts dd {
  font-weight: bold;
  margin: 0;
}

.methodology p {
  font-family: var(--editorial-font);
  font-size: 16px;
  line-height: 1.6;
  opacity: 0.9;
  margin: 0 0 16px;
}

@media (max-width: 1000px) {
  .content-grid { grid-template-columns: 1fr; }
  .summary-column { border-right: none; border-bottom: 4px solid var(--fg); display: grid; grid-template-columns: 1fr 1fr; }
  .summary-card { border-right: 2px solid var(--fg); }
  .summary-card:nth-child(2n) { border-right: none; }
  .meta-panels { grid-template-columns: 1fr; }
  .panel { border-right: none; border-bottom: 4px solid var(--fg); }
}

@media (max-width: 768px) {
  .hero { flex-direction: column; align-items: flex-start; gap: 20px; }
  .hero-text h1 { font-size: 48px; }
  .impact-grid { grid-template-columns: 1fr; }
  .impact-card { border-right: none; }
  .summary-column { grid-template-columns: 1fr; }
  .summary-card { border-right: none; }
}

@keyframes reveal {
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
}

.hero { animation: reveal 0.6s ease forwards; }
.summary-card { animation: reveal 0.6s ease forwards; opacity: 0; }
.summary-card:nth-child(1) { animation-delay: 0.1s; }
.summary-card:nth-child(2) { animation-delay: 0.2s; }
.summary-card:nth-child(3) { animation-delay: 0.3s; }
.summary-card:nth-child(4) { animation-delay: 0.4s; }
.summary-card:nth-child(5) { animation-delay: 0.5s; }
.summary-card:nth-child(6) { animation-delay: 0.6s; }
.impact-card { animation: reveal 0.6s ease forwards; opacity: 0; }
.impact-card:nth-child(1) { animation-delay: 0.3s; }
.impact-card:nth-child(2) { animation-delay: 0.4s; }
.impact-card:nth-child(3) { animation-delay: 0.5s; }
.impact-card:nth-child(4) { animation-delay: 0.6s; }
.panel { animation: reveal 0.6s ease forwards; opacity: 0; }
.panel:nth-child(1) { animation-delay: 0.5s; }
.panel:nth-child(2) { animation-delay: 0.6s; }
.panel:nth-child(3) { animation-delay: 0.7s; }
`;