import * as vscode from 'vscode';

import { registerConfigureAssumptionsCommand } from './commands/configureAssumptionsCommand';
import { registerEnterManualUsageCommand } from './commands/enterManualUsageCommand';
import { registerExportMarkdownCommand } from './commands/exportMarkdownCommand';
import { registerOpenDashboardCommand } from './commands/openDashboardCommand';
import { registerRefreshCommand } from './commands/refreshCommand';
import { CopilotChatUsageProvider } from './providers/CopilotChatUsageProvider';
import { ManualUsageProvider } from './providers/ManualUsageProvider';
import { OfficialCopilotMetricsProvider } from './providers/OfficialCopilotMetricsProvider';
import { ConfigurationService } from './services/ConfigurationService';
import { ExportService } from './services/ExportService';
import { ImpactService, type ImpactSummary } from './services/ImpactService';
import { UsageService } from './services/UsageService';
import { StatusBarController } from './statusbar/StatusBarController';
import { UsageStore } from './storage/UsageStore';
import { DashboardPanel } from './views/DashboardPanel';
import { SidebarProvider } from './views/SidebarProvider';

export function activate(context: vscode.ExtensionContext) {
	const configurationService = new ConfigurationService();
	const usageStore = new UsageStore(context.globalState);
	const providers = [
		new CopilotChatUsageProvider(configurationService),
		new OfficialCopilotMetricsProvider(configurationService),
		new ManualUsageProvider(() => usageStore.getManualUsage()),
	];
	const usageService = new UsageService(providers, usageStore);
	const impactService = new ImpactService();
	const exportService = new ExportService();
	const dashboardPanel = new DashboardPanel();
	const sidebarProvider = new SidebarProvider(context.extensionUri);
	const statusBarController = new StatusBarController(configurationService);
	let currentSummary: ImpactSummary | undefined;

	const refresh = async () => {
		const usage = await usageService.refreshCurrentMonthUsage();
		currentSummary = usage
			? impactService.createImpactSummary(usage, configurationService.getAssumptions())
			: undefined;
		statusBarController.update(currentSummary);
		sidebarProvider.update(currentSummary);
		dashboardPanel.refresh(currentSummary);
	};

	const getSummary = async () => {
		if (!currentSummary) {
			await refresh();
		}

		return currentSummary;
	};

	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider('copilotFootprint.sidebar', sidebarProvider),
		dashboardPanel,
		statusBarController,
		configurationService.onDidChangeConfiguration(() => {
			const latestUsage = usageService.getLatestUsageResult();
			currentSummary = latestUsage
				? impactService.createImpactSummary(latestUsage, configurationService.getAssumptions())
				: currentSummary;
			statusBarController.update(currentSummary);
			sidebarProvider.update(currentSummary);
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
