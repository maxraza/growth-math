---
name: paid-acquisition-break-even
description: Work out break-even ROAS and break-even CPA from unit economics (price, cost of goods, fulfilment, fees, repeat orders, target profit), and check whether a live campaign is above break-even, using the tested growth-math library. Use when someone asks what ROAS or CPA they need, whether a campaign or channel is profitable, how repeat purchases change what they can pay for a customer, or why a "good" ROAS still loses money.
allowed-tools: Bash, Read
---

# Break-even ROAS and CPA

Platform dashboards report ROAS without knowing the margin. This skill supplies the margin.

## Run it

The CLI ships with this plugin at `../../dist/cli.js`, relative to this skill's base directory.

```bash
node "<skill base>/../../dist/cli.js" roas '{"price": 100, "cogs": 40, "fulfilment": 10, "feeRate": 0.03, "otherRate": 0.02, "ordersPerCustomer": 1.6, "targetProfit": 0.1}'
node "<skill base>/../../dist/cli.js" campaign '{"spend": 5000, "revenue": 12000, "margin": 0.45}'
```

If the plugin files are not on disk, `npx -y github:maxraza/growth-math <command> '<json>'` runs
the same CLI.

## Inputs

Per order: `price`, `cogs`, optional `fulfilment` (shipping and handling, an amount),
`feeRate` (payment and marketplace fees, a fraction of price) and `otherRate` (returns allowance,
commissions, a fraction of price). Optional `ordersPerCustomer` over the payback window that
matters to the business, and `targetProfit` as a share of revenue to keep after ads.

## What comes back

`contribution` and `margin` per order, `breakEvenRoas` (1 / margin), `breakEvenCpa`
(contribution), and with a target profit, `targetRoas` and `targetCpa` (null when the target is
not reachable at this margin). `campaign` returns the campaign's ROAS, its profit after ads at the
given margin, and `aboveBreakEven`.

## How to explain it

1. Give the break-even ROAS and CPA first, then the campaign's actual position against them.
2. If repeat orders are in play, show first-order break-even next to the repeat-adjusted one, and
   say which window the business can afford to wait for.
3. Name the biggest lever: usually margin per order, not bid strategy.

## Pitfalls

- Platform-reported revenue is attributed revenue. If the user has incrementality results, use
  incremental revenue; otherwise say that the platform number probably overstates it.
- `ordersPerCustomer` must be over a window the cash flow can survive. A 24-month repeat rate
  does not fund this month's ads.
- Margin must be contribution margin after variable costs, not gross margin from the P&L.
