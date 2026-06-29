---
description: "Use when editing the impact engine under src/impact (or test/impact): TypeScript types, default assumptions, energy/CO₂e/water/tree calculations, end-of-month projection, or number formatters. Covers pure-function rules, exact formulas, units, and required test cases."
applyTo: ["src/impact/**", "test/impact/**"]
---

# Impact Engine (src/impact)

## Purity (hard rule)
- No `import ... from 'vscode'` anywhere under `src/impact`. No I/O and no hidden `Date`/global side effects —
  pass `now: Date` in when time is needed.
- Every function is a pure function of its inputs: same input → same output. This keeps it unit-testable.

## Types (`src/impact/types.ts`)
```ts
export type UsagePeriod = 'today' | 'currentMonthToDate' | 'projectedEndOfMonth';

export interface TokenUsage {
  period: UsagePeriod;
  inputTokens: number; outputTokens: number; totalTokens: number;
}

export interface CurrentMonthUsageSnapshot {
  capturedAt: string;   // ISO timestamp
  month: string;        // 'YYYY-MM'
  inputTokens: number; outputTokens: number; totalTokens: number;
}

export interface ImpactAssumptions {
  energy: { profile: 'low' | 'balanced' | 'high' | 'custom'; kwhPerMillionTokens: number };
  carbon: { gCo2ePerKwh: number };
  water: { litersPerThousandTokens: number };
  tree: { annualAbsorptionKgCo2e: number };
  equivalents: { /* car, train, flight, smartphoneCharge, kettleBoil, ledLight, laptop,
                    shower, washingMachine, dishwasher, bathtub, drinkingWater, mug */ };
}

export interface ImpactEstimate {
  period: UsagePeriod;
  tokens: { inputTokens: number; outputTokens: number; totalTokens: number };
  energy: { kwh: number };
  carbon: { co2eGrams: number; co2eKilograms: number };
  water: { liters: number };
  tree: { equivalentTrees: number; percentOfAnnualTree: number;
          daysForOneTreeToAbsorb: number; treesToOffsetPerYear: number };
  equivalents: ImpactEquivalents;
}

export interface ImpactEquivalents {
  carKm: number; trainKm: number; flightKm: number;
  smartphoneCharges: number; kettleBoils: number; ledLightHours: number; laptopHours: number;
  mugs: number; showerMinutes: number; washingMachineLoads: number;
  dishwasherCycles: number; bathtubs: number; drinkingWaterDays: number;
}
```

## Formulas (`calculator.ts` → `calculateImpact(usage, assumptions)`)
```text
millionTokens    = totalTokens / 1_000_000
energy.kwh       = millionTokens * energy.kwhPerMillionTokens
carbon.co2eGrams = energy.kwh * carbon.gCo2ePerKwh
carbon.co2eKg    = co2eGrams / 1000
water.liters     = totalTokens / 1_000 * water.litersPerThousandTokens

tree.equivalentTrees        = co2eKg / tree.annualAbsorptionKgCo2e
tree.percentOfAnnualTree    = equivalentTrees * 100
tree.daysForOneTreeToAbsorb = equivalentTrees * 365
tree.treesToOffsetPerYear   = Math.ceil(equivalentTrees)

carKm = co2eGrams / car.gCo2ePerKm   trainKm = co2eGrams / train.gCo2ePerKm   flightKm = co2eGrams / flight.gCo2ePerKm
smartphoneCharges = co2eGrams / smartphoneCharge.gCo2e   kettleBoils = co2eGrams / kettleBoil.gCo2e
ledLightHours = energy.kwh / (ledLight.watts / 1000)     laptopHours = energy.kwh / laptop.kwhPerHour
mugs = water.liters / mug.liters                         showerMinutes = water.liters / shower.litersPerMinute
washingMachineLoads = water.liters / washingMachine.litersPerLoad
dishwasherCycles = water.liters / dishwasher.litersPerCycle
bathtubs = water.liters / bathtub.liters                 drinkingWaterDays = water.liters / drinkingWater.litersPerDay
```

## Projection (`projection.ts`)
- `createCurrentMonthToDateUsage(snapshot)` → `TokenUsage` with `period: 'currentMonthToDate'` (tokens pass through).
- `createProjectedEndOfMonthUsage(snapshot, now)`:
```text
elapsedDays = now.getDate()
totalDays   = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
factor      = totalDays / elapsedDays
each token  = Math.round(token * factor)     // period: 'projectedEndOfMonth'
```
- Never project beyond the current month — no yearly projection.

## Default assumptions (`assumptions.ts` → `defaultAssumptions`)
```text
energy: profile 'balanced', kwhPerMillionTokens 8   (low 2.7 / high 20 / custom 8)
carbon: 475 gCo2ePerKwh        water: 1.5 litersPerThousandTokens     tree: 21.77 annualAbsorptionKgCo2e
equivalents: car 120, train 41, flight 180 (gCo2e/km) · smartphoneCharge { gCo2e 8, kwh 0.012 } · kettleBoil 20
             ledLight 10 W · laptop 0.05 kWh/h · shower 8 L/min · washingMachine 50 L · dishwasher 12 L
             bathtub 150 L · drinkingWater 2 L/day · mug 0.25 L
```

## Formatting (`formatters.ts`) — single source of truth, used by every view
```text
formatNumber(v): v<1 → toFixed(4) · v<10 → toFixed(2) · v<100 → toFixed(1) · else Math.round(v).toLocaleString()
formatGrams(v):  v>=1000 → `${formatNumber(v/1000)} kg` · else `${formatNumber(v)} g`
formatLiters(v): `${formatNumber(v)} L`        formatKwh(v): `${formatNumber(v)} kWh`
```

## Tests (`test/impact/**`)
- Cover calculator, projection, and formatters with **normal, zero, and large** token values.
- Zero tokens → all-zero estimate; large values stay finite and round per `formatNumber`; assert exact outputs
  against `defaultAssumptions`.
