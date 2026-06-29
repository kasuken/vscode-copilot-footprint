---
description: "Use when building the dashboard webview, sidebar TreeView, or status bar under src/webview, src/views, or src/statusbar. Covers VS Code theme variables, CSP/nonce, responsive card layout, dashboard sections, real-world equivalents display, and the status bar/tooltip format."
applyTo: ["src/webview/**", "src/views/**", "src/statusbar/**"]
---

# Webview, Views & Status Bar

## Theming — never hardcode colors
```css
body { color: var(--vscode-foreground); background: var(--vscode-editor-background); }
.card { background: var(--vscode-editorWidget-background); border: 1px solid var(--vscode-panel-border); }
.muted { color: var(--vscode-descriptionForeground); }
```
- Support light and dark themes using these variables only.

## Webview security
- Set a Content-Security-Policy and load scripts with a per-render **nonce**. No inline event handlers and no
  remote script/style sources.
- The extension passes data in; format every number with `src/impact/formatters.ts` (never reformat in the webview).

## Dashboard layout
- Responsive card grid: 2–3 columns on desktop, 1 column when narrow.
- Section order: Header → Summary cards → Estimated CO₂e → Estimated Water → Estimated Energy →
  Tree Equivalent → Token breakdown → Assumptions → Methodology → Export actions.
- Every impact card shows **Current Month To Date** and **Projected End Of Month**. Show **Today** only when a
  snapshot delta exists; otherwise render `Today: Not enough data yet`.
- Always include the disclaimer ("Estimated impact based on configurable assumptions.") and the methodology text.

## Real-world equivalents (emoji + label — illustrative, not proof)
```text
CO₂e:  🚗 km driving · 🚆 km by train · ✈️ km flying · 🫖 kettle boils · 📱 smartphone charges · 💡 LED hours
Water: ☕ mugs · 🚿 shower minutes · 🧺 washing loads · 🛁 bathtubs · 🍽️ dishwasher cycles · 💧 drinking-water days
Tree:  🌳 × a tree's full annual CO₂ absorption · 🌲 plant N trees to fully offset this per year
```

## Status bar (`src/statusbar`)
- Default: `$(leaf) Copilot CO₂e: 51.72kg this month`.
- When a daily snapshot delta exists: `$(leaf) Copilot CO₂e: 134.6g today`.
- Click runs `copilotFootprint.openDashboard`; tooltip shows current-month + projected end-of-month CO₂e.
- Respect the `copilotFootprint.showStatusBar` setting.

## Sidebar TreeView (`src/views/SidebarTreeProvider`)
- Items: Current Month (CO₂e / Water / Energy) and Projected End Of Month (CO₂e / Water / Energy),
  plus actions: Open Dashboard, Refresh, Export.
