import * as assert from 'assert';

import { defaultAssumptions } from '../../impact/assumptions';
import { calculateImpact } from '../../impact/calculator';
import type { TokenUsage } from '../../impact/types';

function assertClose(received: number, expected: number, epsilon = 0.000_000_1): void {
	assert.ok(
		Math.abs(received - expected) < epsilon,
		`Expected ${received} to be within ${epsilon} of ${expected}`
	);
}

suite('Impact calculator', () => {
	test('calculates estimates for normal token usage', () => {
		const usage: TokenUsage = {
			period: 'currentMonthToDate',
			inputTokens: 600_000,
			outputTokens: 400_000,
			totalTokens: 1_000_000,
		};

		const estimate = calculateImpact(usage, defaultAssumptions);

		assert.strictEqual(estimate.period, 'currentMonthToDate');
		assert.deepStrictEqual(estimate.tokens, {
			inputTokens: usage.inputTokens,
			outputTokens: usage.outputTokens,
			totalTokens: usage.totalTokens,
		});
		assert.strictEqual(estimate.energy.kwh, 8);
		assert.strictEqual(estimate.carbon.co2eGrams, 3_800);
		assert.strictEqual(estimate.carbon.co2eKilograms, 3.8);
		assert.strictEqual(estimate.water.liters, 1_500);
		assertClose(estimate.tree.equivalentTrees, 3.8 / 21.77);
		assertClose(estimate.tree.percentOfAnnualTree, (3.8 / 21.77) * 100);
		assertClose(estimate.tree.daysForOneTreeToAbsorb, (3.8 / 21.77) * 365);
		assert.strictEqual(estimate.tree.treesToOffsetPerYear, 1);

		assertClose(estimate.equivalents.carKm, 3_800 / 120);
		assertClose(estimate.equivalents.trainKm, 3_800 / 41);
		assertClose(estimate.equivalents.flightKm, 3_800 / 180);
		assert.strictEqual(estimate.equivalents.smartphoneCharges, 475);
		assert.strictEqual(estimate.equivalents.kettleBoils, 190);
		assert.strictEqual(estimate.equivalents.ledLightHours, 800);
		assert.strictEqual(estimate.equivalents.laptopHours, 160);
		assert.strictEqual(estimate.equivalents.mugs, 6_000);
		assert.strictEqual(estimate.equivalents.showerMinutes, 187.5);
		assert.strictEqual(estimate.equivalents.washingMachineLoads, 30);
		assert.strictEqual(estimate.equivalents.dishwasherCycles, 125);
		assert.strictEqual(estimate.equivalents.bathtubs, 10);
		assert.strictEqual(estimate.equivalents.drinkingWaterDays, 750);
	});

	test('returns zero estimates for zero token usage', () => {
		const estimate = calculateImpact({
			period: 'currentMonthToDate',
			inputTokens: 0,
			outputTokens: 0,
			totalTokens: 0,
		}, defaultAssumptions);

		assert.strictEqual(estimate.energy.kwh, 0);
		assert.strictEqual(estimate.carbon.co2eGrams, 0);
		assert.strictEqual(estimate.carbon.co2eKilograms, 0);
		assert.strictEqual(estimate.water.liters, 0);
		assert.strictEqual(estimate.tree.equivalentTrees, 0);
		assert.strictEqual(estimate.tree.percentOfAnnualTree, 0);
		assert.strictEqual(estimate.tree.daysForOneTreeToAbsorb, 0);
		assert.strictEqual(estimate.tree.treesToOffsetPerYear, 0);
		Object.values(estimate.equivalents).forEach(value => assert.strictEqual(value, 0));
	});

	test('keeps large token estimates finite', () => {
		const estimate = calculateImpact({
			period: 'projectedEndOfMonth',
			inputTokens: 650_000_000_000,
			outputTokens: 350_000_000_000,
			totalTokens: 1_000_000_000_000,
		}, defaultAssumptions);

		assert.strictEqual(estimate.energy.kwh, 8_000_000);
		assert.strictEqual(estimate.carbon.co2eGrams, 3_800_000_000);
		assert.strictEqual(estimate.carbon.co2eKilograms, 3_800_000);
		assert.strictEqual(estimate.water.liters, 1_500_000_000);
		assert.ok(Number.isFinite(estimate.tree.equivalentTrees));
		Object.values(estimate.equivalents).forEach(value => assert.ok(Number.isFinite(value)));
	});
});