# growth-math

[![npm](https://img.shields.io/npm/v/growth-math)](https://www.npmjs.com/package/growth-math) [![CI](https://github.com/maxraza/growth-math/actions/workflows/ci.yml/badge.svg)](https://github.com/maxraza/growth-math/actions/workflows/ci.yml) [![licence](https://img.shields.io/npm/l/growth-math)](LICENSE)

Small, tested, dependency-free maths for growth, pricing and AI unit economics, plus a set of
Claude skills that use it.

Most growth arguments go wrong at the arithmetic: annual churn divided by twelve, ROAS judged
without the margin, an elasticity from one small price move stretched across a large one, an AI
feature priced before anyone worked out what a request costs. `growth-math` is the arithmetic,
written once, tested, and documented with its assumptions.

It powers the calculators in [Labs on hraza.online](https://hraza.online/labs).

- **Pure functions.** No I/O, no dependencies, safe in the browser, on a server or at the edge.
- **Rates are fractions.** 5% is `0.05`, everywhere.
- **Assumptions written down.** Each module states its model at the top of the file.
- **A JSON CLI.** One command per calculation, so a script, a spreadsheet macro or an AI agent
  gets the same numbers.
- **Claude skills.** Six skills that call the CLI, so Claude computes the answer instead of
  estimating it.

## What's inside

| Module | What it answers | Try it |
|---|---|---|
| `retention` | Half-life, expected lifetime, LTV proxy and survival curve from monthly churn, and what one point less churn is worth | [Retention half-life](https://hraza.online/labs/retention-half-life) |
| `elasticity` | Arc and point elasticity from two price points, projections on the demand line, profit-maximising price, extrapolation warnings | [Price elasticity](https://hraza.online/labs/price-elasticity-calculator) |
| `roas` | Break-even ROAS and CPA from unit economics, with repeat orders and a target profit | [Break-even ROAS](https://hraza.online/labs/break-even-roas-calculator) |
| `healthScore` | The Growth Health Score: ten questions, a multiplicative score across pricing, acquisition, retention and data, and the lever to fix first | [Growth Health Score](https://hraza.online/labs/growth-health-score) |
| `llmCost` | LLM API cost per request, day, month and year with caching and batch, across a dated price table | [LLM token cost](https://hraza.online/labs/llm-token-cost-calculator) |
| `vram` | GPU memory to run an LLM locally (weights, KV cache, overhead) and the largest context a card holds | [LLM VRAM](https://hraza.online/labs/llm-vram-calculator) |
| `lossRatio` | Insurance loss, LAE, expense and combined ratios on trade or statutory basis, with an indicated rate change | [Loss ratio](https://hraza.online/labs/insurance-loss-ratio-calculator) |
| `earning` | One annual policy's written, earned and unearned premium by calendar year, with pro-rata cancellation | |

## Install

```bash
npm install growth-math
```

Node 18 or newer. To track the repo directly, `npm install github:maxraza/growth-math` also works:
the built `dist/` is committed, so it needs no build step.

## Use the library

```ts
import { retention, roas, elasticity } from "growth-math";

retention.computeRetention(0.05, { arpu: 100, grossMargin: 0.8 });
// current: half-life 13.5 months, lifetime 20 months, LTV 1,600
// improved (4% churn): half-life 17.0 months, lifetime 25 months, LTV 2,000

roas.computeRoas({ price: 100, cogs: 40, fulfilment: 10, feeRate: 0.03 });
// margin 0.47, break-even ROAS 2.13, break-even CPA 47

elasticity.computeElasticity(100, 1000, 110, 920);
// arc elasticity about -0.87: inelastic, so this price rise grew revenue
```

Each module is also importable on its own: `import { computeVram } from "growth-math/vram"`.

## Use the CLI

```bash
npx growth-math help
npx growth-math retention '{"churn": 0.05, "arpu": 100, "grossMargin": 0.8}'
echo '{"price": 100, "cogs": 40, "fulfilment": 10}' | npx growth-math roas
```

Input is a JSON object, as an argument or on stdin. Output is JSON on stdout. Bad input exits
with code 1 and `{"error": "...", "usage": "..."}` on stderr. Commands:

`retention`, `retention-curve`, `elasticity`, `elasticity-project`, `roas`, `campaign`,
`health-questions`, `health-score`, `llm-prices`, `llm-cost`, `llm-compare`, `vram`,
`vram-max-context`, `loss-ratio`, `earning`.

## Use it from Claude

The repo is a Claude Code plugin marketplace with six skills:

| Skill | Use it for |
|---|---|
| `retention-math` | What a churn rate means, what a customer is worth, what a churn cut is worth, AI trial tourists |
| `pricing-elasticity` | Reading a price test, projecting a price change, choosing the next price to test |
| `paid-acquisition-break-even` | The ROAS and CPA a business can afford, and whether a campaign clears them |
| `growth-health-check` | A ten-question growth diagnostic that names the weakest lever |
| `llm-unit-economics` | What an AI feature costs to run, which model is cheapest, whether a model fits a GPU |
| `insurance-ratios` | Combined ratio, rate adequacy, earned and unearned premium |

Install in Claude Code:

```
/plugin marketplace add maxraza/growth-math
/plugin install growth-math@growth-math
```

Then ask in plain words, for example "our monthly churn is 4% and ARPU is $60, what is a customer
worth and what is a point of churn worth?" Each skill runs the bundled CLI and explains the result,
including the assumptions behind it.

## Assumptions worth knowing

- **Retention** assumes constant monthly churn. Real cohorts usually drop fast early and flatten.
  For products with many trial users, measure churn after month 3 for the lifetime of real
  customers.
- **Elasticity projections** use the straight line through the two observations, not a
  constant-elasticity curve, which explodes far from the data. Results outside the observed range
  are flagged as extrapolation.
- **ROAS** uses contribution margin per order. Platform-attributed revenue usually overstates
  incremental revenue.
- **LLM prices** are list prices copied from vendor pricing pages on the date in `PRICES_AS_OF`.
  Cache writes, long-context tiers, regional multipliers and tool fees are not modelled. Pass your
  own prices when the table is out of date.
- **VRAM** is an estimate. Engines reserve compute buffers that grow with batch size, and vision or
  speech encoders add weights.
- **Loss ratios** depend on how mature the period is: incurred losses include reserves that
  develop over time.

## Develop

```bash
npm install
npm test          # unit tests plus a smoke test of every CLI command
npm run typecheck
npm run build     # rebuilds dist/, which is committed
```

Issues and pull requests are welcome. A new calculation needs a model comment at the top of its
module, tests with hand-checked values, and a CLI command.

## Licence

MIT. Built by [Hassan Raza](https://hraza.online).
