import * as vscode from 'vscode';

import type { UsageStore } from '../storage/UsageStore';

export function registerEnterManualUsageCommand(
	context: vscode.ExtensionContext,
	usageStore: UsageStore,
	refresh: () => Promise<void>
): void {
	context.subscriptions.push(vscode.commands.registerCommand('copilotFootprint.enterManualUsage', async () => {
		const inputTokens = await askForTokenCount('Current month input tokens');
		if (inputTokens === undefined) {
			return;
		}

		const outputTokens = await askForTokenCount('Current month output tokens');
		if (outputTokens === undefined) {
			return;
		}

		await usageStore.saveManualUsage(inputTokens, outputTokens);
		await refresh();
		void vscode.window.showInformationMessage('Copilot Footprint manual current-month usage saved.');
	}));
}

async function askForTokenCount(prompt: string): Promise<number | undefined> {
	const value = await vscode.window.showInputBox({
		prompt,
		placeHolder: '0',
		validateInput: input => {
			const parsed = parseTokenCount(input);
			return parsed === undefined ? 'Enter a nonnegative whole number.' : undefined;
		},
	});

	return value === undefined ? undefined : parseTokenCount(value);
}

function parseTokenCount(value: string): number | undefined {
	const trimmed = value.trim();
	if (!/^\d+$/.test(trimmed)) {
		return undefined;
	}

	const parsed = Number(trimmed);
	return Number.isSafeInteger(parsed) ? parsed : undefined;
}