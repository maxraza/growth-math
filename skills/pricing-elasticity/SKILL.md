---
name: pricing-elasticity
description: Measure price elasticity of demand from two observed price and volume points, classify it, project volume, revenue and profit at a new price, and find the profit-maximising price, using the tested growth-math library. Use when someone ran a price change or test and asks whether demand is elastic, what a price rise or cut will do to revenue or profit, or what price to test next.
allowed-tools: Bash, Read
---

# Price elasticity

Compute elasticity from evidence, then be honest about how far that evidence stretches.

## Run it

The CLI ships with this plugin at `../../dist/cli.js`, relative to this skill's base directory.

```bash
node "<skill base>/../../dist/cli.js" elasticity '{"p1": 100, "q1": 1000, "p2": 110, "q2": 920}'
node "<skill base>/../../dist/cli.js" elasticity-project '{"p1": 100, "q1": 1000, "p2": 110, "q2": 920, "price": 115, "unitCost": 40}'
```

If the plugin files are not on disk, `npx -y github:maxraza/growth-math <command> '<json>'` runs
the same CLI.

## Inputs

Two observations of the same product: price and quantity before (`p1`, `q1`) and after (`p2`,
`q2`). Quantities must cover comparable periods and audiences. For a projection add `price`, and
`unitCost` for profit and the profit-maximising price.

## What comes back

- `elasticity`: arc (midpoint) elasticity, the default because it gives the same answer whichever
  way the price moved, plus point elasticity and a classification. `|E| > 1` is elastic (a price
  rise loses revenue), `|E| < 1` inelastic.
- `elasticity-project`: volume, revenue and profit at the new price on the straight demand line
  through the two points, whether that price is an `extrapolation` outside the observed range,
  and `profitMaxPrice` on the line.

## How to explain it

1. State the elasticity and what it means for revenue in one sentence.
2. Give the projection, and if `extrapolation` is true, say plainly that the number is outside
   the evidence and should be tested, not trusted.
3. Recommend the next test: a price inside or just beyond the observed range, one segment, one
   full purchase cycle, with the expected result written down first.

## Pitfalls

- One small price move says little about a large one. That is why projections use the straight
  line between observations, not a constant-elasticity curve, which explodes far from the data.
- Seasonality, promotions, mix changes and competitor moves all masquerade as elasticity. Ask
  what else changed between the two periods.
- Elasticity differs by segment. A blended number can hide an elastic segment and an inelastic
  one moving in opposite directions.
