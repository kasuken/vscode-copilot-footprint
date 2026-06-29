import type { CurrentMonthUsageSnapshot } from '../impact/types';
import type { ConfigurationService } from '../services/ConfigurationService';
import type { UsageProvider } from './UsageProvider';

export class ExperimentalInternalCopilotProvider implements UsageProvider {
	readonly id = 'experimentalInternal';
	readonly name = 'Experimental Copilot Internal Endpoint';
	readonly isExperimental = true;

	constructor(private readonly configurationService: ConfigurationService) {}

	async isAvailable(): Promise<boolean> {
		return this.configurationService.isExperimentalInternalEndpointEnabled() && false;
	}

	async getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot> {
		throw new Error('Experimental internal Copilot provider is not implemented yet.');
	}
}