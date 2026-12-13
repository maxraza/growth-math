---
name: retention-math
description: Turn a churn rate into retention half-life, expected customer lifetime, an LTV proxy, a survival curve and the value of cutting churn by one point, using the tested growth-math library. Use when someone gives a churn or retention rate and asks what it means, how long customers last, what a customer is worth, what a churn improvement is worth, or how to read retention for an AI product with trial tourists.
allowed-tools: Bash, Read
---

# Retention maths

Answer retention questions with computed numbers, not mental arithmetic. The model assumes a
constant monthly churn rate, which is a simplification: say so when it matters.

## Run it

The CLI ships with this plugin at `../../dist/cli.js`, relative to this skill's base directory.

```bash
node "<skill base>/../../dist/cli.js" retention '{"churn": 0.05, "arpu": 100, "grossMargin": 0.8}'
node "<skill base>/../../dist/cli.js" retention-curve '{"churn": 0.05, "months": 24}'
```

If the plugin files are not on disk, `npx -y github:maxraza/growth-math retention '<json>'` runs
the same CLI.

## Inputs

- `churn`: **monthly** churn as a fraction (5% is `0.05`). Required.
- `arpu`: average monthly revenue per customer. Optional, needed for the LTV proxy.
- `grossMargin`: fraction, optional. Without it the LTV proxy is revenue, not profit.

Convert before running:
- Annual churn `A` to monthly: `1 - (1 - A)^(1/12)`. Never divide by 12.
- Monthly retention `R` to churn: `1 - R`.
- Logo churn and revenue churn are different numbers. Ask which one they have.

## What comes back

`current` and `improved` snapshots (churn one percentage point lower, floored at 0.1%), each with
`halfLife` (months until half a cohort is gone), `lifetime` (1 / churn), `ltv` and `retainedAt12`,
plus the `gain` between them.

## How to explain it

1. Lead with half-life in plain words: "half of a starting cohort is gone after about 13 months".
2. Show what one point of churn is worth in months of lifetime and in LTV. That is usually the
   number that changes a roadmap.
3. State the assumption: constant churn. Real curves usually drop fast early and flatten later.

## AI products and trial tourists

AI products often attract curious sign-ups who leave within the first months. A single churn rate
blended across those users understates how well the remaining customers retain. When the user has
cohort data:
- Report early retention (month 0 to month 3) separately from retention after month 3.
- Run this skill on the churn rate **after** month 3 for the lifetime and LTV of real customers.
- Treat month-3 retention as an onboarding and targeting metric, not a loyalty metric.

## Pitfalls

- Churn of 0 or 1 is invalid: the CLI returns an error.
- LTV proxy ignores discounting, expansion revenue and acquisition cost. Do not present it as a
  valuation.
- Do not compare a monthly-plan churn rate with an annual-plan one without converting.
