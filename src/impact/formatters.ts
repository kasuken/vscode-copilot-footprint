export function formatNumber(value: number): string {
	if (value < 1) {
		return value.toFixed(4);
	}

	if (value < 10) {
		return value.toFixed(2);
	}

	if (value < 100) {
		return value.toFixed(1);
	}

	return Math.round(value).toLocaleString();
}

export function formatGrams(value: number): string {
	if (value >= 1000) {
		return `${formatNumber(value / 1000)} kg`;
	}

	return `${formatNumber(value)} g`;
}

export function formatLiters(value: number): string {
	return `${formatNumber(value)} L`;
}

export function formatKwh(value: number): string {
	return `${formatNumber(value)} kWh`;
}

export function formatTokens(value: number): string {
	return Math.round(value).toLocaleString();
}

export function formatTrees(value: number): string {
	return `${formatNumber(value)} trees`;
}