import * as vscode from 'vscode';

import { registerConfigureAssumptionsCommand } from './commands/configureAssumptionsCommand';
import { registerEnterManualUsageCommand } from './commands/enterManualUsageCommand';
import { registerExportMarkdownCommand } from './commands/exportMarkdownCommand';
import { registerOpenDashboardCommand } from './commands/openDashboardCommand';
import { registerRefreshCommand } from './commands/refreshCommand';
import { ExperimentalInternalCopilotProvider } from './providers/ExperimentalInternalCopilotProvider';
import { ManualUsageProvider } from './providers/ManualUsageProvider';
import { MockUsageProvider } from './providers/MockUsageProvider';
import { OfficialCopilotMetricsProvider } from './providers/OfficialCopilotMetricsProvider';
import { ConfigurationService } from './services/ConfigurationService';
import { ExportService } from './services/ExportService';
import { ImpactService, type ImpactSummary } from './services/ImpactService';
import { UsageService } from './services/UsageService';
import { StatusBarController } from './statusbar/StatusBarController';
import { UsageStore } from './storage/UsageStore';
import { DashboardPanel } from './views/DashboardPanel';
import { SidebarTreeProvider } from './views/SidebarTreeProvider';

export function activate(context: vscode.ExtensionContext) {
	const configurationService = new ConfigurationService();
	const usageStore = new UsageStore(context.globalState);
	const providers = [
		new ManualUsageProvider(() => usageStore.getManualUsage()),
		new MockUsageProvider(),
		new OfficialCopilotMetricsProvider(),
		new ExperimentalInternalCopilotProvider(configurationService),
	];
	const usageService = new UsageService(providers, usageStore);
	const impactService = new ImpactService(usageStore);
	const exportService = new ExportService();
	const dashboardPanel = new DashboardPanel();
	const sidebarTreeProvider = new SidebarTreeProvider();
	const statusBarController = new StatusBarController(configurationService);
	let currentSummary: ImpactSummary | undefined;

	const refresh = async () => {
		const usage = await usageService.refreshCurrentMonthUsage();
		currentSummary = usage
			? impactService.createImpactSummary(usage, configurationService.getAssumptions())
			: undefined;
		statusBarController.update(currentSummary);
		sidebarTreeProvider.update(currentSummary);
		dashboardPanel.refresh(currentSummary);
	};

	const getSummary = async () => {
		if (!currentSummary) {
			await refresh();
		}

		return currentSummary;
	};

	context.subscriptions.push(
		vscode.window.createTreeView('copilotFootprint.sidebar', { treeDataProvider: sidebarTreeProvider }),
		dashboardPanel,
		statusBarController,
		configurationService.onDidChangeConfiguration(() => {
			const latestUsage = usageService.getLatestUsageResult();
			currentSummary = latestUsage
				? impactService.createImpactSummary(latestUsage, configurationService.getAssumptions())
				: currentSummary;
			statusBarController.update(currentSummary);
			sidebarTreeProvider.update(currentSummary);
			dashboardPanel.refresh(currentSummary);
		})
	);

	registerOpenDashboardCommand(context, dashboardPanel, getSummary);
	registerRefreshCommand(context, refresh);
	registerConfigureAssumptionsCommand(context);
	registerEnterManualUsageCommand(context, usageStore, refresh);
	registerExportMarkdownCommand(context, exportService, getSummary);

	void refresh();
}

export function deactivate() {}
