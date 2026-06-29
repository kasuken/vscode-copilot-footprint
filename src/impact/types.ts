export type UsagePeriod = 'today' | 'currentMonthToDate' | 'projectedEndOfMonth';

export type ImpactProfile = 'low' | 'balanced' | 'high' | 'custom';

export interface TokenUsage {
	period: UsagePeriod;
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
}

export interface CurrentMonthUsageSnapshot {
	capturedAt: string;
	month: string;
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
}

export interface ImpactAssumptions {
	energy: {
		profile: ImpactProfile;
		kwhPerMillionTokens: number;
	};
	carbon: {
		gCo2ePerKwh: number;
	};
	water: {
		litersPerThousandTokens: number;
	};
	tree: {
		annualAbsorptionKgCo2e: number;
	};
	equivalents: {
		car: {
			gCo2ePerKm: number;
		};
		train: {
			gCo2ePerKm: number;
		};
		flight: {
			gCo2ePerKm: number;
		};
		smartphoneCharge: {
			gCo2e: number;
			kwh: number;
		};
		kettleBoil: {
			gCo2e: number;
		};
		ledLight: {
			watts: number;
		};
		laptop: {
			kwhPerHour: number;
		};
		shower: {
			litersPerMinute: number;
		};
		washingMachine: {
			litersPerLoad: number;
		};
		dishwasher: {
			litersPerCycle: number;
		};
		bathtub: {
			liters: number;
		};
		drinkingWater: {
			litersPerDay: number;
		};
		mug: {
			liters: number;
		};
	};
}

export interface ImpactEstimate {
	period: UsagePeriod;
	tokens: {
		inputTokens: number;
		outputTokens: number;
		totalTokens: number;
	};
	energy: {
		kwh: number;
	};
	carbon: {
		co2eGrams: number;
		co2eKilograms: number;
	};
	water: {
		liters: number;
	};
	tree: {
		equivalentTrees: number;
		percentOfAnnualTree: number;
		daysForOneTreeToAbsorb: number;
		treesToOffsetPerYear: number;
	};
	equivalents: ImpactEquivalents;
}

export interface ImpactEquivalents {
	carKm: number;
	trainKm: number;
	flightKm: number;
	smartphoneCharges: number;
	kettleBoils: number;
	ledLightHours: number;
	laptopHours: number;
	mugs: number;
	showerMinutes: number;
	washingMachineLoads: number;
	dishwasherCycles: number;
	bathtubs: number;
	drinkingWaterDays: number;
}