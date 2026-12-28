import type { ImpactSummary } from '../services/ImpactService';
import type { DisplayRow, ImpactDisplaySection } from '../views/impactSummaryViewModel';
import { createImpactSummaryViewModel } from '../views/impactSummaryViewModel';

export function getSidebarHtml(summary: ImpactSummary | undefined, nonce: string): string {
	if (!summary) {
		return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<title>Copilot Footprint Sidebar</title>
<style nonce="${nonce}">${css}</style>
</head>
<body>
<div class="shell">
<div class="panel">
<p class="muted">No current-month estimate yet.</p>
${actionsHtml()}
</div>
</div>
${scriptHtml(nonce)}
</body>
</html>`;
	}

	const display = createImpactSummaryViewModel(summary);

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
<div class="shell">
${actionsHtml(true)}
${display.experimentalWarning ? `<div class="warning">⚠ ${escapeHtml(display.experimentalWarning)}</div>` : ''}

<div class="summary-list">
${display.summaryRows.map((row: DisplayRow) => `<div class="stat-row"><span>${escapeHtml(row.label)}</span><strong>${escapeHtml(row.value)}</strong></div>`).join('')}
</div>

<div class="impact-list">
${display.impactSections.map(impactSectionHtml).join('')}
</div>

<div class="panel">
<h2>Tokens</h2>
${display.tokenRows.map(factRow).join('')}
</div>

<div class="panel">
<h2>Assumptions</h2>
${display.assumptionRows.map(factRow).join('')}
</div>

<div class="panel disclaimer">
<p>${escapeHtml(display.disclaimer)}</p>
</div>

</div>
${scriptHtml(nonce)}
</body>
</html>`;
}

function actionsHtml(hasData = false): string {
	return `<div class="actions">
<button data-command="copilotFootprint.openDashboard">Dashboard</button>
<button data-command="copilotFootprint.refresh">Refresh</button>
${hasData ? `<button data-command="copilotFootprint.exportMarkdown">Export</button>` : ''}
<button data-command="copilotFootprint.configureAssumptions">Settings</button>
</div>`;
}

function impactSectionHtml(section: ImpactDisplaySection): string {
	return `
<div class="impact-section">
	<h3>${escapeHtml(section.title)}</h3>
	<div class="period">
		<span class="muted">Month To Date</span>
		<span class="value">${escapeHtml(section.currentMonthToDate)}</span>
	</div>
	<div class="period">
		<span class="muted">Projected End</span>
		<span class="value">${escapeHtml(section.projectedEndOfMonth)}</span>
	</div>
	<ul class="equivalents">
		${section.equivalents.map((val: string) => `<li>${escapeHtml(val)}</li>`).join('')}
	</ul>
</div>`;
}

function factRow(row: DisplayRow): string {
	return `<div class="fact-row"><span class="label">${escapeHtml(row.label)}</span><span class="value">${escapeHtml(row.value)}</span></div>`;
}

function scriptHtml(nonce: string): string {
	return `<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.querySelectorAll('button[data-command]').forEach(button => {
  button.addEventListener('click', () => vscode.postMessage({ command: button.dataset.command }));
});
</script>`;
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
}

body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--primary-font);
  background-image: 
    linear-gradient(rgba(128, 128, 128, 0.1) 1px, transparent 1px), 
    linear-gradient(90deg, rgba(128, 128, 128, 0.1) 1px, transparent 1px);
  background-size: 20px 20px;
  background-position: center top;
}

.shell {
  padding: 16px 12px;
  display: grid;
  gap: 16px;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

button {
  font-family: var(--data-font);
  font-size: 11px;
  text-transform: uppercase;
  background: var(--fg);
  color: var(--bg);
  border: 2px solid var(--fg);
  padding: 6px 8px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s ease;
}

button:hover {
  background: var(--bg);
  color: var(--fg);
  box-shadow: 2px 2px 0 var(--fg);
  transform: translate(-2px, -2px);
}

.warning {
  background: var(--fg);
  color: var(--bg);
  padding: 8px;
  font-family: var(--data-font);
  font-weight: bold;
  text-transform: uppercase;
  font-size: 11px;
  border: 2px solid var(--fg);
}

.summary-list {
  background: var(--vscode-editorWidget-background);
  border: 2px solid var(--fg);
}

.stat-row {
  padding: 10px;
  border-bottom: 2px solid var(--fg);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-row:last-child {
  border-bottom: none;
}

.stat-row span {
  font-family: var(--data-font);
  font-size: 11px;
  text-transform: uppercase;
  opacity: 0.8;
}

.stat-row strong {
  font-family: var(--primary-font);
  font-size: 13px;
  font-weight: 800;
  text-align: right;
}

.impact-list {
  display: grid;
  gap: 16px;
}

.impact-section {
  background: var(--vscode-editorWidget-background);
  border: 2px solid var(--fg);
  padding: 16px;
}

.impact-section h3 {
  font-family: var(--editorial-font);
  font-size: 20px;
  font-style: italic;
  font-weight: normal;
  margin: 0 0 16px;
  border-bottom: 2px solid var(--fg);
  padding-bottom: 8px;
}

.period {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.period .muted {
  font-family: var(--data-font);
  font-size: 10px;
  text-transform: uppercase;
  opacity: 0.7;
}

.period .value {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: -0.5px;
}

.equivalents {
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--data-font);
  font-size: 11px;
  opacity: 0.8;
  line-height: 1.6;
}

.equivalents li::before {
  content: '→';
  margin-right: 6px;
}

.panel {
  background: var(--vscode-editorWidget-background);
  border: 2px solid var(--fg);
  padding: 16px;
}

.panel h2 {
  font-family: var(--data-font);
  font-size: 12px;
  text-transform: uppercase;
  margin: 0 0 12px;
  letter-spacing: 1px;
}

.fact-row {
  display: flex;
  justify-content: space-between;
  font-family: var(--data-font);
  font-size: 11px;
  border-bottom: 1px dashed var(--fg);
  padding: 8px 0;
}

.fact-row:last-child {
  border-bottom: none;
}

.fact-row .label { opacity: 0.7; }
.fact-row .value { font-weight: bold; }

.disclaimer p {
  font-family: var(--editorial-font);
  font-style: italic;
  font-size: 13px;
  opacity: 0.8;
  margin: 0;
}

@keyframes reveal {
  0% { opacity: 0; transform: translateY(10px); }
  100% { opacity: 1; transform: translateY(0); }
}

.actions { animation: reveal 0.4s ease forwards; }
.summary-list { animation: reveal 0.4s ease forwards; opacity: 0; animation-delay: 0.1s; }
.impact-section { animation: reveal 0.4s ease forwards; opacity: 0; }
.impact-section:nth-child(1) { animation-delay: 0.2s; }
.impact-section:nth-child(2) { animation-delay: 0.3s; }
.impact-section:nth-child(3) { animation-delay: 0.4s; }
.impact-section:nth-child(4) { animation-delay: 0.5s; }
.panel { animation: reveal 0.4s ease forwards; opacity: 0; }
.panel:nth-child(5) { animation-delay: 0.6s; }
.panel:nth-child(6) { animation-delay: 0.7s; }
`;
