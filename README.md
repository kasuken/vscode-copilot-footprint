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
- **Today view** when enough local snapshot data exists to compute it from stored snapshots.
- **Dashboard, activity bar sidebar, and status bar surfaces** for quick visibility inside VS Code.
- **Provider-based usage pipeline** with manual and mock providers enabled for the MVP.
- **Local snapshot storage** using VS Code global state.
- **Configurable assumptions** for energy profile, carbon intensity, water usage, and tree equivalent.
- **Markdown export support** for sharing estimated current-month results.

The GitHub-supported metrics provider and experimental internal provider are present as safe unavailable providers while the manual and mock experience is validated.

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

1. Manual usage provider
2. Mock usage provider
3. Official Copilot metrics provider, unavailable in the initial MVP
4. Experimental internal Copilot provider, disabled by default and unavailable in the initial MVP

The experimental internal provider is disabled by default, opt-in only, and must fail safely when unavailable.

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
| `copilotFootprint.experimental.useInternalCopilotEndpoint` | Enable the disabled-by-default experimental internal endpoint provider. |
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

### The dashboard shows mock data

This is expected until manual usage is entered. Use `Copilot Footprint: Enter Manual Token Usage` to provide current-month input and output token totals.

### Today's estimate is unavailable

This is expected until the extension has enough local snapshot data to compute today's usage as the difference between the latest snapshot and a previous daily snapshot.

### The official metrics provider is unavailable

Use the manual usage provider or mock provider while developing. Providers should fail safely and never fabricate daily usage from monthly data.

## Resources

- [VS Code Extension API](https://code.visualstudio.com/api)
- [VS Code Webviews](https://code.visualstudio.com/api/extension-guides/webview)
- [GitHub Copilot documentation](https://docs.github.com/copilot)
- [GitHub Copilot metrics API documentation](https://docs.github.com/rest/copilot/copilot-metrics)
