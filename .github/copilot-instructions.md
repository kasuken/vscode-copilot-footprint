# Copilot Footprint — Project Instructions

Copilot Footprint is a VS Code extension that **estimates** the environmental footprint
(energy, CO₂e, water, tree equivalent, and real-world equivalents) of GitHub Copilot
token usage for the **current Copilot usage month**.

It is an **estimation and awareness tool**, not an audited environmental reporting tool.
Every value is an estimate derived from configurable assumptions.

## Non-negotiable product guardrails

These apply to all UI text, webview content, status bar, exports, README, comments, and commit messages.

### Time scope — current month only
- Only report the current Copilot usage month.
- Allowed periods: `currentMonthToDate`, `projectedEndOfMonth`, and `today` **only** when it can be
  computed from local snapshots (latest snapshot − previous daily snapshot). Otherwise show
  "Today: Not enough data yet" — never fabricate daily usage from monthly data.
- **Never** add "Last 30 Days", "Previous Month", "Projected Year", or any historical/yearly trend.
  These imply data continuity the source cannot reliably provide.

### Language
- Always say **"Estimated"**.
- **Never** use these words to describe results: Actual, Real, Audited, Precise, Certified.
- Surface a disclaimer wherever numbers appear, e.g. _"Estimated impact based on configurable assumptions."_
- Never claim to measure GitHub's real infrastructure, data center, hardware, model runtime, batching,
  power usage effectiveness, water usage, or grid mix.
- The goal is **awareness, not guilt** — never shame the user.

### Privacy & data boundaries
- Never send usage data to any third-party service.
- Do not track user behavior beyond token-usage estimates.
- Do not require GitHub Enterprise or organization-admin permissions.
- The undocumented endpoint `https://api.github.com/copilot_internal/user` must **never** be a required
  dependency. Support it only behind the disabled-by-default setting
  `copilotFootprint.experimental.useInternalCopilotEndpoint`, show a UI warning when enabled, and fail safely.

## Architecture

- All usage data flows through a **provider abstraction**. Providers return **only** a current-month
  snapshot; the extension derives every view. Contract (`UsageProvider`): `id`, `name`,
  `isExperimental`, `isAvailable()`, `getCurrentMonthUsage()`.
- Provider priority: `ManualUsageProvider` → `MockUsageProvider` → `OfficialCopilotMetricsProvider` →
  `ExperimentalInternalCopilotProvider` (experimental is last and opt-in only).
- Derived views are computed in-extension, never by a provider:
  - `currentMonthToDate` = latest snapshot
  - `projectedEndOfMonth` = snapshot projected by elapsed/total days in the month
  - `today` = latest snapshot − previous daily snapshot (only when available)
- **Keep the impact math pure**: modules under `src/impact/**` must not import `vscode` and must have
  no side effects — pure functions of their inputs.
- Snapshots are stored in `globalState` under the key `copilotFootprint.snapshots`. MVP keeps only
  current-month snapshots.

### Target layout
```text
src/
  extension.ts
  commands/      # one file per command (open/refresh/configure/export/enterManualUsage)
  impact/        # types.ts, assumptions.ts, calculator.ts, projection.ts, formatters.ts (pure, no vscode)
  providers/     # UsageProvider.ts + Manual/Mock/Official/Experimental implementations
  services/      # ConfigurationService, UsageService, ImpactService, ExportService
  storage/       # UsageStore.ts (snapshots)
  statusbar/     # StatusBarController.ts
  views/         # DashboardPanel.ts, SidebarTreeProvider.ts
  webview/       # dashboardHtml.ts, dashboard.css, dashboard.ts
test/impact/     # calculator/projection/formatters tests
```

## Conventions

- **TypeScript**, compiled with `tsc` to `./out`. Keep `strict` typing; avoid `any`.
- **Replace the scaffold.** The generated `vscode-copilot-footprint.helloWorld` command, its handler in
  `extension.ts`, and the "Hello World" `package.json` contribution are placeholders — remove them and wire the
  real commands, views, activity-bar entry, and settings instead.
- **Commands** are prefixed `copilotFootprint.` (e.g. `copilotFootprint.openDashboard`).
- **Settings keys** are prefixed `copilotFootprint.`.
- **Webview**: use VS Code theme CSS variables (`--vscode-foreground`, `--vscode-editor-background`,
  `--vscode-editorWidget-background`, `--vscode-panel-border`, `--vscode-descriptionForeground`); never
  hardcode colors; support light/dark; responsive 1/2/3-column grid; load scripts via a CSP with a nonce.
- **Number formatting** lives in `src/impact/formatters.ts` — do not re-implement formatting in views.

## Core formulas (reference)

```text
energy_kWh           = totalTokens / 1_000_000 * kwhPerMillionTokens
co2e_g               = energy_kWh * gCo2ePerKwh        co2e_kg = co2e_g / 1000
water_L              = totalTokens / 1_000 * litersPerThousandTokens
treeEquivalent       = co2e_kg / annualTreeAbsorptionKgCo2e
projectedEndOfMonth  = currentMonthToDate / elapsedDays * totalDaysInMonth
```

Defaults (all configurable): energy profile **Balanced = 8** kWh/1M tokens (low 2.7 / high 20);
carbon **475** gCO₂e/kWh; water **1.5** L/1,000 tokens; tree **21.77** kg CO₂e/year.

## Dev workflow

- `npm run watch` (background build), `npm run compile`, `npm run lint`, `npm test`.
- Add unit tests for the calculator, projection, and formatters covering **normal, zero, and large** values.
- Build the MVP incrementally: types → assumptions → calculator → projection → tests → mock provider →
  dashboard → status bar → manual provider → snapshot storage → export → settings → methodology → sidebar.
