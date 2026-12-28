---
description: "Use when implementing or editing usage providers under src/providers (Manual, Mock, Official Copilot metrics, Local Copilot Chat logs). Covers the UsageProvider contract, provider priority, the current-month-snapshot-only rule, and local debug-log reading."
applyTo: ["src/providers/**"]
---

# Usage Providers (src/providers)

## Contract (`UsageProvider.ts`)
```ts
import { CurrentMonthUsageSnapshot } from '../impact/types';

export interface UsageProvider {
  readonly id: string;
  readonly name: string;
  readonly isExperimental: boolean;
  isAvailable(): Promise<boolean>;
  getCurrentMonthUsage(): Promise<CurrentMonthUsageSnapshot>;
}
```

## Rules
- A provider returns **only** a `CurrentMonthUsageSnapshot`. Never compute `currentMonthToDate` or
  `projectedEndOfMonth` inside a provider — the extension derives those views.
- Set `month` to the current `YYYY-MM` and `capturedAt` to an ISO timestamp.
- Selection priority (first available wins): **Local Copilot Chat logs → Official → Manual**. Keep `MockUsageProvider` for
  tests/dev demos only; do not register it in the default extension activation path.
- Gate every provider behind `isAvailable()` and fail safely — never throw to the UI; fall back to the next provider.

## ManualUsageProvider
- User enters current-month **input** and **output** tokens; `totalTokens = inputTokens + outputTokens`.
- End-of-month projection is computed by the extension, never entered manually.

## MockUsageProvider (dev/demo only)
```ts
readonly id = 'mock'; readonly name = 'Mock Usage Provider'; readonly isExperimental = false;
async isAvailable() { return true; }
async getCurrentMonthUsage() {
  const totalTokens = 13_610_526;
  return {
    capturedAt: new Date().toISOString(),
    month: new Date().toISOString().slice(0, 7),
    inputTokens: Math.round(totalTokens * 0.65),
    outputTokens: Math.round(totalTokens * 0.35),
    totalTokens
  };
}
```

## OfficialCopilotMetricsProvider
- Use GitHub-supported Copilot metrics where available; `isExperimental = false`.
- Must work without GitHub Enterprise and without organization-admin permissions.

## CopilotChatUsageProvider (preferred default, privacy-safe)
- `isExperimental = false`; reads the local GitHub Copilot Chat debug logs that VS Code writes under
  `workspaceStorage/<hash>/{GitHub.copilot-chat,github.copilot-chat,GitHub.copilot,github.copilot}/debug-logs/`.
- Active when `copilotFootprint.localCopilotChat.enabled` is `true` (default `true`).
- Each Copilot Chat request is an `llm_request` JSONL event with `attrs.inputTokens` / `attrs.outputTokens` and a
  millisecond `ts`. Sum only events whose `ts` falls in the current month (`getMonthKey(new Date(ts))`).
- Read **local files only** — never send usage data anywhere. Missing/empty logs report unavailable so selection
  falls back to the next provider. Keep filesystem access injectable so the provider stays unit-testable.
