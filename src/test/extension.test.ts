import * as assert from 'assert';

import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
	test('contributes the Copilot Footprint commands', async () => {
		const commands = await vscode.commands.getCommands(true);

		assert.ok(commands.includes('copilotFootprint.openDashboard'));
		assert.ok(commands.includes('copilotFootprint.refresh'));
		assert.ok(commands.includes('copilotFootprint.configureAssumptions'));
		assert.ok(commands.includes('copilotFootprint.exportMarkdown'));
		assert.ok(commands.includes('copilotFootprint.enterManualUsage'));
	});

	test('runs refresh without requiring external usage data', async () => {
		await assert.doesNotReject(Promise.resolve(
			vscode.commands.executeCommand('copilotFootprint.refresh')
		));
	});

	test('uses the internal Copilot endpoint by default', () => {
		assert.strictEqual(
			vscode.workspace
				.getConfiguration('copilotFootprint')
				.get<boolean>('experimental.useInternalCopilotEndpoint'),
			true
		);
	});
});
