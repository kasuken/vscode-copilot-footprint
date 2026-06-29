import * as vscode from 'vscode';

export function registerRefreshCommand(
	context: vscode.ExtensionContext,
	refresh: () => Promise<void>
): void {
	context.subscriptions.push(vscode.commands.registerCommand('copilotFootprint.refresh', async () => {
		await refresh();
		vscode.window.setStatusBarMessage('Copilot Footprint refreshed.', 2500);
	}));
}