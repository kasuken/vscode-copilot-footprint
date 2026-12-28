import * as vscode from 'vscode';

import type { ImpactSummary } from '../services/ImpactService';
import { getSidebarHtml } from '../webview/sidebarHtml';

export class SidebarProvider implements vscode.WebviewViewProvider, vscode.Disposable {
	private view?: vscode.WebviewView;
	private summary: ImpactSummary | undefined;
	private readonly disposables: vscode.Disposable[] = [];

	constructor(private readonly extensionUri: vscode.Uri) {}

	resolveWebviewView(
		webviewView: vscode.WebviewView,
		context: vscode.WebviewViewResolveContext,
		token: vscode.CancellationToken
	): void | Thenable<void> {
		this.view = webviewView;

		webviewView.webview.options = {
			enableScripts: true,
			localResourceRoots: [this.extensionUri],
		};

		webviewView.webview.onDidReceiveMessage(message => {
			if (message.command) {
				vscode.commands.executeCommand(message.command);
			}
		}, undefined, this.disposables);

		this.updateWebview();
	}

	update(summary: ImpactSummary | undefined): void {
		this.summary = summary;
		this.updateWebview();
	}

	dispose(): void {
		this.disposables.forEach(d => d.dispose());
	}

	private updateWebview() {
		if (!this.view) {
			return;
		}

		const nonce = getNonce();
		this.view.webview.html = getSidebarHtml(this.summary, nonce);
	}
}

function getNonce(): string {
	let text = '';
	const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	for (let i = 0; i < 32; i++) {
		text += possible.charAt(Math.floor(Math.random() * possible.length));
	}
	return text;
}
