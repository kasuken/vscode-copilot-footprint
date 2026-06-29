import type { ImpactAssumptions, ImpactProfile } from './types';

export const defaultEnergyKwhPerMillionTokens: Record<ImpactProfile, number> = {
	low: 2.7,
	balanced: 8,
	high: 20,
	custom: 8,
};

export const defaultAssumptions: ImpactAssumptions = {
	energy: {
		profile: 'balanced',
		kwhPerMillionTokens: defaultEnergyKwhPerMillionTokens.balanced,
	},
	carbon: {
		gCo2ePerKwh: 475,
	},
	water: {
		litersPerThousandTokens: 1.5,
	},
	tree: {
		annualAbsorptionKgCo2e: 21.77,
	},
	equivalents: {
		car: {
			gCo2ePerKm: 120,
		},
		train: {
			gCo2ePerKm: 41,
		},
		flight: {
			gCo2ePerKm: 180,
		},
		smartphoneCharge: {
			gCo2e: 8,
			kwh: 0.012,
		},
		kettleBoil: {
			gCo2e: 20,
		},
		ledLight: {
			watts: 10,
		},
		laptop: {
			kwhPerHour: 0.05,
		},
		shower: {
			litersPerMinute: 8,
		},
		washingMachine: {
			litersPerLoad: 50,
		},
		dishwasher: {
			litersPerCycle: 12,
		},
		bathtub: {
			liters: 150,
		},
		drinkingWater: {
			litersPerDay: 2,
		},
		mug: {
			liters: 0.25,
		},
	},
};