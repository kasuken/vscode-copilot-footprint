import * as vscode from 'vscode';

import type { ImpactSummary } from '../services/ImpactService';
import type { DashboardPanel } from '../views/DashboardPanel';

export function registerOpenDashboardCommand(
	context: vscode.ExtensionContext,
	dashboardPanel: DashboardPanel,
	getSummary: () => Promise<ImpactSummary | undefined>
): void {
	context.subscriptions.push(vscode.commands.registerCommand('copilotFootprint.openDashboard', async () => {
		const summary = await getSummary();
		if (!summary) {
			void vscode.window.showWarningMessage('Copilot Footprint could not load current-month usage.');
			return;
		}

		dashboardPanel.show(summary);
	}));
}