import * as vscode from 'vscode';

import { formatGrams, formatKwh, formatLiters } from '../impact/formatters';
import type { ImpactEstimate } from '../impact/types';
import type { ImpactSummary } from '../services/ImpactService';

interface SidebarItem {
	label: string;
	description?: string;
	children?: SidebarItem[];
	command?: vscode.Command;
}

export class SidebarTreeProvider implements vscode.TreeDataProvider<SidebarItem> {
	private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<SidebarItem | undefined>();
	readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;
	private summary: ImpactSummary | undefined;

	update(summary: ImpactSummary | undefined): void {
		this.summary = summary;
		this.onDidChangeTreeDataEmitter.fire(undefined);
	}

	getTreeItem(element: SidebarItem): vscode.TreeItem {
		const treeItem = new vscode.TreeItem(
			element.label,
			element.children ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None
		);
		treeItem.description = element.description;
		treeItem.command = element.command;
		return treeItem;
	}

	getChildren(element?: SidebarItem): SidebarItem[] {
		if (element?.children) {
			return element.children;
		}

		if (!this.summary) {
			return [
				{ label: 'No current-month estimate yet' },
				...this.createActions(),
			];
		}

		return [
			this.createImpactGroup('Current Month', this.summary.currentMonthToDate),
			this.createImpactGroup('Projected End Of Month', this.summary.projectedEndOfMonth),
			this.summary.today
				? this.createImpactGroup('Today', this.summary.today)
				: { label: 'Today', children: [{ label: 'Not enough data yet' }] },
			...this.createActions(),
		];
	}

	private createImpactGroup(label: string, estimate: ImpactEstimate): SidebarItem {
		return {
			label,
			children: [
				{ label: 'Estimated CO2e', description: `${formatGrams(estimate.carbon.co2eGrams)} CO2e` },
				{ label: 'Estimated Water', description: formatLiters(estimate.water.liters) },
				{ label: 'Estimated Energy', description: formatKwh(estimate.energy.kwh) },
			],
		};
	}

	private createActions(): SidebarItem[] {
		return [
			createAction('Open Dashboard', 'copilotFootprint.openDashboard'),
			createAction('Refresh', 'copilotFootprint.refresh'),
			createAction('Export', 'copilotFootprint.exportMarkdown'),
		];
	}
}

function createAction(label: string, command: string): SidebarItem {
	return {
		label,
		command: {
			command,
			title: label,
		},
	};
}