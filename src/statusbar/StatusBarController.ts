import * as vscode from 'vscode';

import { formatGrams } from '../impact/formatters';
import type { ConfigurationService } from '../services/ConfigurationService';
import type { ImpactSummary } from '../services/ImpactService';

export class StatusBarController implements vscode.Disposable {
	private readonly item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
	private readonly disposables: vscode.Disposable[] = [this.item];
	private summary: ImpactSummary | undefined;

	constructor(private readonly configurationService: ConfigurationService) {
		this.item.command = 'copilotFootprint.openDashboard';
		this.item.name = 'Copilot Footprint';
		this.disposables.push(this.configurationService.onDidChangeConfiguration(() => this.refresh()));
	}

	update(summary: ImpactSummary | undefined): void {
		this.summary = summary;
		this.refresh();
	}

	dispose(): void {
		this.disposables.forEach(disposable => disposable.dispose());
	}

	private refresh(): void {
		if (!this.configurationService.isStatusBarVisible()) {
			this.item.hide();
			return;
		}

		if (!this.summary) {
			this.item.text = '$(leaf) Copilot Footprint';
			this.item.tooltip = 'Estimated impact based on configurable assumptions.';
			this.item.show();
			return;
		}

		const displayedEstimate = this.summary.today ?? this.summary.currentMonthToDate;
		const suffix = this.summary.today ? 'today' : 'this month';
		this.item.text = `$(leaf) Estimated Copilot CO2e: ${formatGrams(displayedEstimate.carbon.co2eGrams)} ${suffix}`;
		this.item.tooltip = [
			'Copilot Footprint',
			`Estimated current month: ${formatGrams(this.summary.currentMonthToDate.carbon.co2eGrams)} CO2e`,
			`Estimated projected end of month: ${formatGrams(this.summary.projectedEndOfMonth.carbon.co2eGrams)} CO2e`,
			'Click to open dashboard',
		].join('\n');
		this.item.show();
	}
}