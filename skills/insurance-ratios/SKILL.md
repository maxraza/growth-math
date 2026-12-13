---
name: insurance-ratios
description: Compute insurance loss ratio, LAE ratio, expense ratio (trade or statutory basis), combined ratio, underwriting result and an indicated rate change, and split one annual policy's premium into written, earned and unearned by calendar year with pro-rata cancellation, using the tested growth-math library. Use for insurance pricing, underwriting profitability, combined ratio questions, rate adequacy, or premium earning and unearned premium reserve questions.
allowed-tools: Bash, Read
---

# Insurance ratios and premium earning

## Run it

The CLI ships with this plugin at `../../dist/cli.js`, relative to this skill's base directory.

```bash
node "<skill base>/../../dist/cli.js" loss-ratio '{"earnedPremium": 1000000, "incurredLosses": 620000, "lae": 50000, "expenses": 280000, "writtenPremium": 1100000, "targetCombined": 0.95}'
node "<skill base>/../../dist/cli.js" earning '{"premium": 1200, "inception": "2026-03-15", "cancellation": "2026-09-30"}'
```

If the plugin files are not on disk, `npx -y github:maxraza/growth-math <command> '<json>'` runs
the same CLI.

## Ratios

- loss ratio = incurred losses / earned premium
- LAE ratio = loss adjustment expenses / earned premium
- expense ratio = underwriting expenses / premium base
- combined ratio = loss ratio + LAE ratio + expense ratio

The expense base is a convention: the trade basis divides by **written** premium, the statutory
or financial basis by **earned** premium. Pass `writtenPremium` for the trade basis; without it
the earned basis is used. The result says which basis it used: always report it.

With `targetCombined`, the result includes the permissible loss ratio and the indicated rate
change needed to reach the target. Treat the indication as a starting point for an actuarial
review, not a filed rate.

## Premium earning

One annual policy: cover runs from inception to one year later (a 29 February inception expires on
28 February). Premium earns daily pro rata, is fully written on inception, and a cancellation
writes back the unexpired share as a negative on the cancellation date. The result gives written,
earned and unearned premium at each 31 December, by calendar year.

## Pitfalls

- Incurred losses include reserves (IBNR), so a young book's loss ratio moves as claims develop.
  Ask how mature the period is.
- Do not mix accident-year and calendar-year figures in one ratio.
- Earned premium, not written, is the denominator for losses.
