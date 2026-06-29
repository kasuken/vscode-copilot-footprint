import * as vscode from 'vscode';

import type { CurrentMonthUsageSnapshot } from '../impact/types';

const snapshotsKey = 'copilotFootprint.snapshots';
const manualUsageKey = 'copilotFootprint.manualUsage';

export interface ManualUsageData {
	month: string;
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
	updatedAt: string;
}

export class UsageStore {
	constructor(
		private readonly globalState: vscode.Memento,
		private readonly nowProvider: () => Date = () => new Date()
	) {}

	getSnapshots(month = getMonthKey(this.nowProvider())): CurrentMonthUsageSnapshot[] {
		return this.getStoredSnapshots()
			.filter(snapshot => snapshot.month === month)
			.sort((left, right) => left.capturedAt.localeCompare(right.capturedAt));
	}

	async addSnapshot(snapshot: CurrentMonthUsageSnapshot): Promise<void> {
		const currentMonth = getMonthKey(this.nowProvider());
		const snapshots = this.getStoredSnapshots()
			.filter(storedSnapshot => storedSnapshot.month === currentMonth);

		if (snapshot.month === currentMonth) {
			snapshots.push(snapshot);
		}

		await this.globalState.update(snapshotsKey, snapshots);
	}

	getLatestSnapshot(): CurrentMonthUsageSnapshot | undefined {
		return this.getSnapshots().at(-1);
	}

	getPreviousDailySnapshot(
		latestSnapshot: CurrentMonthUsageSnapshot
	): CurrentMonthUsageSnapshot | undefined {
		const latestDay = latestSnapshot.capturedAt.slice(0, 10);
		return this.getSnapshots(latestSnapshot.month)
			.filter(snapshot => snapshot.capturedAt.slice(0, 10) < latestDay)
			.at(-1);
	}

	getManualUsage(): ManualUsageData | undefined {
		const manualUsage = this.globalState.get<ManualUsageData>(manualUsageKey);
		if (!manualUsage || manualUsage.month !== getMonthKey(this.nowProvider())) {
			return undefined;
		}

		return manualUsage;
	}

	async saveManualUsage(inputTokens: number, outputTokens: number): Promise<ManualUsageData> {
		const now = this.nowProvider();
		const manualUsage: ManualUsageData = {
			month: getMonthKey(now),
			inputTokens,
			outputTokens,
			totalTokens: inputTokens + outputTokens,
			updatedAt: now.toISOString(),
		};

		await this.globalState.update(manualUsageKey, manualUsage);
		return manualUsage;
	}

	private getStoredSnapshots(): CurrentMonthUsageSnapshot[] {
		return this.globalState.get<CurrentMonthUsageSnapshot[]>(snapshotsKey, []);
	}
}

export function getMonthKey(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	return `${year}-${month}`;
}