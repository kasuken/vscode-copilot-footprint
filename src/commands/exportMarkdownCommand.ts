import * as vscode from 'vscode';

import type { ExportService } from '../services/ExportService';
import type { ImpactSummary } from '../services/ImpactService';

export function registerExportMarkdownCommand(
	context: vscode.ExtensionContext,
	exportService: ExportService,
	getSummary: () => Promise<ImpactSummary | undefined>
): void {
	context.subscriptions.push(vscode.commands.registerCommand('copilotFootprint.exportMarkdown', async () => {
		const summary = await getSummary();
		if (!summary) {
			void vscode.window.showWarningMessage('Copilot Footprint could not export because current-month usage is unavailable.');
			return;
		}

		const target = await vscode.window.showSaveDialog({
			defaultUri: vscode.Uri.file(`copilot-footprint-${summary.usage.snapshot.month}.md`),
			filters: { Markdown: ['md'] },
			saveLabel: 'Export Report',
		});

		if (!target) {
			return;
		}

		await vscode.workspace.fs.writeFile(
			target,
			Buffer.from(exportService.createMarkdownReport(summary), 'utf8')
		);
		void vscode.window.showInformationMessage('Copilot Footprint Markdown report exported.');
	}));
}