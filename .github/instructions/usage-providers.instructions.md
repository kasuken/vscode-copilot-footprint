---
description: "Use when implementing or editing usage providers under src/providers (Manual, Mock, Official Copilot metrics, Experimental internal). Covers the UsageProvider contract, provider priority, the current-month-snapshot-only rule, and experimental endpoint safety."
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
- A provider returns **only** a `CurrentMonthUsageSnapshot`. Never compute `today`, `currentMonthToDate`, or
  `projectedEndOfMonth` inside a provider — the extension derives those views.
- Set `month` to the current `YYYY-MM` and `capturedAt` to an ISO timestamp.
- Selection priority (first available wins): **Manual → Mock → Official → Experimental**.
- Gate every provider behind `isAvailable()` and fail safely — never throw to the UI; fall back to the next provider.

## ManualUsageProvider
- User enters current-month **input** and **output** tokens; `totalTokens = inputTokens + outputTokens`.
- End-of-month projection is computed by the extension, never entered manually.

## MockUsageProvider (always available — dev/demo)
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

## ExperimentalInternalCopilotProvider (high risk, opt-in only)
- `isExperimental = true`; backed by the undocumented `https://api.github.com/copilot_internal/user`.
- Active **only** when `copilotFootprint.experimental.useInternalCopilotEndpoint` is `true` (default `false`).
- Must **never** be a required dependency. Show a UI warning when enabled, and on any error / block / incomplete
  response report unavailable so selection falls back to the next provider.
