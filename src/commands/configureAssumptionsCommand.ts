import * as vscode from 'vscode';

export function registerConfigureAssumptionsCommand(context: vscode.ExtensionContext): void {
	context.subscriptions.push(vscode.commands.registerCommand(
		'copilotFootprint.configureAssumptions',
		async () => vscode.commands.executeCommand('workbench.action.openSettings', 'copilotFootprint')
	));
}