import * as assert from 'assert';

import {
	formatGrams,
	formatKwh,
	formatLiters,
	formatNumber,
	formatTokens,
	formatTrees,
} from '../../impact/formatters';

suite('Impact formatters', () => {
	test('formats numbers by magnitude', () => {
		assert.strictEqual(formatNumber(0), '0.0000');
		assert.strictEqual(formatNumber(0.12345), '0.1235');
		assert.strictEqual(formatNumber(1.234), '1.23');
		assert.strictEqual(formatNumber(12.34), '12.3');
		assert.strictEqual(formatNumber(1234.56), Math.round(1234.56).toLocaleString());
	});

	test('formats grams as grams or kilograms', () => {
		assert.strictEqual(formatGrams(999.4), `${Math.round(999.4).toLocaleString()} g`);
		assert.strictEqual(formatGrams(1_000), '1.00 kg');
		assert.strictEqual(formatGrams(3_800), '3.80 kg');
	});

	test('formats liters, kWh, tokens, and trees', () => {
		assert.strictEqual(formatLiters(77_576), `${Math.round(77_576).toLocaleString()} L`);
		assert.strictEqual(formatKwh(108.9), `${Math.round(108.9).toLocaleString()} kWh`);
		assert.strictEqual(formatKwh(8), '8.00 kWh');
		assert.strictEqual(formatTokens(12_431_882), Math.round(12_431_882).toLocaleString());
		assert.strictEqual(formatTrees(2.46), '2.46 trees');
	});
});