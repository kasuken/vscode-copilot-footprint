import * as vscode from 'vscode';

import { defaultAssumptions, defaultEnergyKwhPerMillionTokens } from '../impact/assumptions';
import type { ImpactAssumptions, ImpactProfile } from '../impact/types';

const sectionName = 'copilotFootprint';

export class ConfigurationService {
	getAssumptions(): ImpactAssumptions {
		const configuration = vscode.workspace.getConfiguration(sectionName);
		const profile = getImpactProfile(configuration.get<string>('impactProfile'));
		const kwhPerMillionTokens = configuration.get<number>(
			`energy.kwhPerMillionTokens.${profile}`,
			defaultEnergyKwhPerMillionTokens[profile]
		);

		return {
			energy: {
				profile,
				kwhPerMillionTokens,
			},
			carbon: {
				gCo2ePerKwh: configuration.get<number>(
					'carbon.gCo2ePerKwh',
					defaultAssumptions.carbon.gCo2ePerKwh
				),
			},
			water: {
				litersPerThousandTokens: configuration.get<number>(
					'water.litersPerThousandTokens',
					defaultAssumptions.water.litersPerThousandTokens
				),
			},
			tree: {
				annualAbsorptionKgCo2e: configuration.get<number>(
					'tree.annualAbsorptionKgCo2e',
					defaultAssumptions.tree.annualAbsorptionKgCo2e
				),
			},
			equivalents: defaultAssumptions.equivalents,
		};
	}

	isStatusBarVisible(): boolean {
		return vscode.workspace
			.getConfiguration(sectionName)
			.get<boolean>('showStatusBar', true);
	}

	isExperimentalInternalEndpointEnabled(): boolean {
		return vscode.workspace
			.getConfiguration(sectionName)
			.get<boolean>('experimental.useInternalCopilotEndpoint', false);
	}

	onDidChangeConfiguration(listener: () => void): vscode.Disposable {
		return vscode.workspace.onDidChangeConfiguration(event => {
			if (event.affectsConfiguration(sectionName)) {
				listener();
			}
		});
	}
}

function getImpactProfile(value: string | undefined): ImpactProfile {
	if (value === 'low' || value === 'balanced' || value === 'high' || value === 'custom') {
		return value;
	}

	return 'balanced';
}