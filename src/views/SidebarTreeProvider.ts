import * as vscode from 'vscode';

import type { ImpactSummary } from '../services/ImpactService';
import type { DisplayRow, ImpactDisplaySection } from './impactSummaryViewModel';
import { createImpactSummaryViewModel } from './impactSummaryViewModel';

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

		const viewModel = createImpactSummaryViewModel(this.summary);

		return [
			{ label: 'Summary', children: viewModel.summaryRows.map(createRowItem) },
			...(viewModel.experimentalWarning ? [{ label: 'Provider Warning', children: [{ label: viewModel.experimentalWarning }] }] : []),
			...viewModel.impactSections.map(section => this.createImpactGroup(section)),
			{ label: 'Token Breakdown', children: viewModel.tokenRows.map(createRowItem) },
			{ label: 'Assumptions', children: viewModel.assumptionRows.map(createRowItem) },
			{ label: 'Methodology', children: viewModel.methodology.map(label => ({ label })) },
			{ label: 'Disclaimer', children: [{ label: viewModel.disclaimer }] },
			...this.createActions(),
		];
	}

	private createImpactGroup(section: ImpactDisplaySection): SidebarItem {
		return {
			label: section.title,
			children: [
				{ label: 'Current Month To Date', description: section.currentMonthToDate },
				{ label: 'Projected End Of Month', description: section.projectedEndOfMonth },
				{ label: 'Equivalents', children: section.equivalents.map(label => ({ label })) },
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

function createRowItem(row: DisplayRow): SidebarItem {
	return {
		label: row.label,
		description: row.value,
	};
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