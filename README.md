<div align="center">

# Copilot Footprint

*Estimated environmental impact awareness for GitHub Copilot usage in VS Code*

![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.125.0-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24.x-3c873a?style=flat-square&logo=node.js&logoColor=white)

[Overview](#overview) • [MVP Scope](#mvp-scope) • [How It Works](#how-it-works) • [Getting Started](#getting-started) • [Development](#development) • [Troubleshooting](#troubleshooting)

</div>

Copilot Footprint is a Visual Studio Code extension that estimates the environmental footprint of GitHub Copilot token usage for the current Copilot usage month. It turns token counts into estimated energy, CO2e, water, tree equivalent, and everyday comparisons using configurable assumptions.

> [!IMPORTANT]
> Copilot Footprint is an estimation and awareness tool, not a compliance or reporting tool. Estimated impact is based on configurable assumptions and should not be interpreted as a measurement of GitHub infrastructure, model runtime, batching, power usage effectiveness, water usage, or grid mix.

## Overview

Copilot usage is often invisible once it becomes part of daily development. This extension helps make that usage easier to reason about by showing estimated impact for the current Copilot usage month directly in VS Code.

The extension is designed around three principles:

- **Awareness, not guilt**: show useful estimated context without shaming the developer.
- **Privacy by default**: keep usage data local and never send token estimates to a third-party service.
- **Transparent assumptions**: make the estimation model visible and configurable.

## MVP Scope

Version `0.1.0` includes:

- **Current month estimates** for Copilot token usage, energy, CO2e, water, and tree equivalent.
- **Projected end-of-month view** based on elapsed days in the current usage month.
- **Dashboard, activity bar sidebar, and status bar surfaces** for quick visibility inside VS Code.
- **Provider-based usage pipeline** with the internal Copilot endpoint preferred by default, plus official metrics and manual fallbacks.
- **Local snapshot storage** using VS Code global state.
- **Configurable assumptions** for energy profile, carbon intensity, water usage, and tree equivalent.
- **Markdown export support** for sharing estimated current-month results.

The internal Copilot endpoint is the preferred default provider and uses the signed-in GitHub account in VS Code. The official metrics provider can still use GitHub-supported Copilot metrics report data when an organization or enterprise slug is configured and the signed-in GitHub account has permission to view Copilot metrics. Providers fail safely to the next source when unavailable.

> [!NOTE]
> The extension only reports the current Copilot usage month and no other time scopes.

## How It Works

Copilot Footprint collects a current-month usage snapshot from the first available provider, stores snapshots locally, and derives every view inside the extension.

```mermaid
flowchart LR
    Provider[Usage provider] --> Snapshot[Current-month snapshot]
    Snapshot --> Store[Local VS Code globalState]
    Store --> Views[Dashboard, sidebar, status bar, export]
    Assumptions[Configurable assumptions] --> Impact[Estimated impact calculator]
    Snapshot --> Impact
    Impact --> Views
```

Provider priority:

1. Experimental internal Copilot provider, enabled by default
2. Official Copilot metrics provider, when configured and authenticated
3. Manual usage provider
Mock usage data remains available in code for tests and development demos, but it is not registered in the default extension activation path.

The experimental internal provider reuses the Copilot account endpoint used by Copilot Insights. It fails safely when unavailable, uses explicit token totals when present, and otherwise estimates token-equivalent usage from AI credits.

When the internal endpoint returns AI-credit quota data but not token totals, Copilot Footprint converts used AI credits into an estimated token-equivalent value using `copilotFootprint.experimental.tokensPerAiCredit`.

### Estimation Model

Default assumptions:

| Assumption | Default |
| --- | ---: |
| Energy profile, balanced | `8 kWh / 1M tokens` |
| Energy profile, low | `2.7 kWh / 1M tokens` |
| Energy profile, high | `20 kWh / 1M tokens` |
| Carbon intensity | `475 gCO2e / kWh` |
| Water usage | `1.5 L / 1,000 tokens` |
| Tree equivalent | `21.77 kg CO2e / tree / year` |

Core formulas:

```text
energy_kWh = totalTokens / 1,000,000 * kwhPerMillionTokens
co2e_g = energy_kWh * gCo2ePerKwh
co2e_kg = co2e_g / 1,000
water_L = totalTokens / 1,000 * litersPerThousandTokens
treeEquivalent = co2e_kg / annualTreeAbsorptionKgCo2e
projectedEndOfMonth = currentMonthToDate / elapsedDays * totalDaysInMonth
```

## Getting Started

### Prerequisites

- [Visual Studio Code](https://code.visualstudio.com/) compatible with the extension engine version
- [Node.js](https://nodejs.org/) 24.x for development
- [Git](https://git-scm.com/downloads)

### Install Locally

This repository is currently set up as a VS Code extension project.

```bash
git clone https://github.com/kasuken/vscode-copilot-footprint.git
cd vscode-copilot-footprint
npm install
npm run compile
```

Open the project in VS Code and press `F5` to launch the extension development host.

## Usage

Copilot Footprint exposes commands under the `Copilot Footprint` command group:

- `Copilot Footprint: Open Dashboard`
- `Copilot Footprint: Refresh`
- `Copilot Footprint: Configure Assumptions`
- `Copilot Footprint: Enter Manual Token Usage`
- `Copilot Footprint: Export Markdown Report`

Every screen that shows numbers should also show the disclaimer: **Estimated impact based on configurable assumptions.**

## Configuration

Settings use the `copilotFootprint.` prefix:

| Setting | Purpose |
| --- | --- |
| `copilotFootprint.impactProfile` | Select the low, balanced, high, or custom energy estimate profile. |
| `copilotFootprint.energy.kwhPerMillionTokens.low` | Configure the low energy estimate per million tokens. |
| `copilotFootprint.energy.kwhPerMillionTokens.balanced` | Configure the balanced energy estimate per million tokens. |
| `copilotFootprint.energy.kwhPerMillionTokens.high` | Configure the high energy estimate per million tokens. |
| `copilotFootprint.energy.kwhPerMillionTokens.custom` | Configure the custom energy estimate per million tokens. |
| `copilotFootprint.carbon.gCo2ePerKwh` | Configure the carbon intensity assumption. |
| `copilotFootprint.water.litersPerThousandTokens` | Configure the water estimate per thousand tokens. |
| `copilotFootprint.tree.annualAbsorptionKgCo2e` | Configure the tree equivalent assumption. |
| `copilotFootprint.officialMetrics.organization` | GitHub organization slug for the official Copilot metrics API. |
| `copilotFootprint.officialMetrics.enterprise` | GitHub enterprise slug for the official Copilot metrics API, used when no organization slug is configured. |
| `copilotFootprint.experimental.useInternalCopilotEndpoint` | Use the internal Copilot endpoint as the preferred provider. Enabled by default; disable to skip it. |
| `copilotFootprint.experimental.tokensPerAiCredit` | Estimated token-equivalent usage per Copilot AI credit when the internal endpoint does not return token totals. |
| `copilotFootprint.showStatusBar` | Show or hide the Copilot Footprint status bar item. |

> [!WARNING]
> The undocumented `https://api.github.com/copilot_internal/user` endpoint must never be required. It should only be used when the experimental setting is explicitly enabled, with clear UI warning text and safe fallback behavior.

## Project Structure

The intended extension layout is organized around pure impact calculation, provider abstractions, VS Code services, storage, and UI surfaces:

```text
src/
  extension.ts
  commands/
  impact/
  providers/
  services/
  storage/
  statusbar/
  views/
  webview/
  test/impact/
```

Impact modules should stay pure: no `vscode` imports, no side effects, and deterministic outputs from inputs.

## Development

Install dependencies:

```bash
npm install
```

Compile TypeScript:

```bash
npm run compile
```

Run the compiler in watch mode:

```bash
npm run watch
```

Run linting:

```bash
npm run lint
```

Run tests:

```bash
npm test
```

## Privacy

Copilot Footprint should keep token usage estimates local to VS Code storage and should not send usage data to third-party services. The extension should not require GitHub Enterprise or organization-admin permissions.

## Troubleshooting

### No current-month data is shown

This is expected when the internal endpoint, official metrics provider, and manual usage provider are unavailable. Confirm you are signed into GitHub in VS Code, configure `copilotFootprint.officialMetrics.organization` or `copilotFootprint.officialMetrics.enterprise`, or use `Copilot Footprint: Enter Manual Token Usage` to provide current-month input and output token totals.

### The official metrics provider is unavailable

Confirm that an organization or enterprise slug is configured, the GitHub account is signed in, and the account has permission to view Copilot metrics. Providers fail safely and fall back to manual usage when official metrics are unavailable.

## Resources

- [VS Code Extension API](https://code.visualstudio.com/api)
- [VS Code Webviews](https://code.visualstudio.com/api/extension-guides/webview)
- [GitHub Copilot documentation](https://docs.github.com/copilot)
- [GitHub Copilot metrics API documentation](https://docs.github.com/rest/copilot/copilot-metrics)
