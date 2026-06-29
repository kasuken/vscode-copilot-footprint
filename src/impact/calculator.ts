import type { ImpactAssumptions, ImpactEstimate, TokenUsage } from './types';

export function calculateImpact(
	usage: TokenUsage,
	assumptions: ImpactAssumptions
): ImpactEstimate {
	const totalTokens = usage.totalTokens;
	const millionTokens = totalTokens / 1_000_000;

	const energyKwh = millionTokens * assumptions.energy.kwhPerMillionTokens;
	const co2eGrams = energyKwh * assumptions.carbon.gCo2ePerKwh;
	const co2eKilograms = co2eGrams / 1000;
	const waterLiters = (totalTokens / 1_000) * assumptions.water.litersPerThousandTokens;
	const equivalentTrees = co2eKilograms / assumptions.tree.annualAbsorptionKgCo2e;
	const percentOfAnnualTree = equivalentTrees * 100;
	const daysForOneTreeToAbsorb = equivalentTrees * 365;
	const treesToOffsetPerYear = Math.ceil(equivalentTrees);

	const equivalents = {
		carKm: co2eGrams / assumptions.equivalents.car.gCo2ePerKm,
		trainKm: co2eGrams / assumptions.equivalents.train.gCo2ePerKm,
		flightKm: co2eGrams / assumptions.equivalents.flight.gCo2ePerKm,
		smartphoneCharges: co2eGrams / assumptions.equivalents.smartphoneCharge.gCo2e,
		kettleBoils: co2eGrams / assumptions.equivalents.kettleBoil.gCo2e,
		ledLightHours: energyKwh / (assumptions.equivalents.ledLight.watts / 1000),
		laptopHours: energyKwh / assumptions.equivalents.laptop.kwhPerHour,
		mugs: waterLiters / assumptions.equivalents.mug.liters,
		showerMinutes: waterLiters / assumptions.equivalents.shower.litersPerMinute,
		washingMachineLoads: waterLiters / assumptions.equivalents.washingMachine.litersPerLoad,
		dishwasherCycles: waterLiters / assumptions.equivalents.dishwasher.litersPerCycle,
		bathtubs: waterLiters / assumptions.equivalents.bathtub.liters,
		drinkingWaterDays: waterLiters / assumptions.equivalents.drinkingWater.litersPerDay,
	};

	return {
		period: usage.period,
		tokens: {
			inputTokens: usage.inputTokens,
			outputTokens: usage.outputTokens,
			totalTokens: usage.totalTokens,
		},
		energy: {
			kwh: energyKwh,
		},
		carbon: {
			co2eGrams,
			co2eKilograms,
		},
		water: {
			liters: waterLiters,
		},
		tree: {
			equivalentTrees,
			percentOfAnnualTree,
			daysForOneTreeToAbsorb,
			treesToOffsetPerYear,
		},
		equivalents,
	};
}