import * as crypto from 'crypto';
import * as vscode from 'vscode';

import type { ImpactSummary } from '../services/ImpactService';
import { getDashboardHtml } from '../webview/dashboardHtml';

export class DashboardPanel implements vscode.Disposable {
	private panel: vscode.WebviewPanel | undefined;
	private latestSummary: ImpactSummary | undefined;
	private readonly disposables: vscode.Disposable[] = [];

	show(summary: ImpactSummary): void {
		this.latestSummary = summary;

		if (!this.panel) {
			this.panel = vscode.window.createWebviewPanel(
				'copilotFootprint.dashboard',
				'Copilot Footprint',
				vscode.ViewColumn.One,
				{ enableScripts: true }
			);

			this.panel.onDidDispose(() => {
				this.panel = undefined;
			}, undefined, this.disposables);

			this.panel.webview.onDidReceiveMessage(async message => {
				if (message?.command === 'refresh') {
					await vscode.commands.executeCommand('copilotFootprint.refresh');
				} else if (message?.command === 'export') {
					await vscode.commands.executeCommand('copilotFootprint.exportMarkdown');
				} else if (message?.command === 'configure') {
					await vscode.commands.executeCommand('copilotFootprint.configureAssumptions');
				} else if (message?.command === 'manual') {
					await vscode.commands.executeCommand('copilotFootprint.enterManualUsage');
				}
			}, undefined, this.disposables);
		}

		this.panel.reveal(vscode.ViewColumn.One);
		this.render();
	}

	refresh(summary: ImpactSummary | undefined): void {
		this.latestSummary = summary;
		if (this.panel && summary) {
			this.render();
		}
	}

	dispose(): void {
		this.panel?.dispose();
		this.disposables.forEach(disposable => disposable.dispose());
	}

	private render(): void {
		if (!this.panel || !this.latestSummary) {
			return;
		}

		this.panel.webview.html = getDashboardHtml(this.latestSummary, createNonce());
	}
}

function createNonce(): string {
	return crypto.randomBytes(16).toString('hex');
}