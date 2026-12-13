---
name: growth-health-check
description: Run the Growth Health Score, a ten-question diagnostic across pricing, acquisition, retention and data, score it with a multiplicative (geometric mean) model, and name the weakest lever to fix first, using the tested growth-math library. Use when someone asks for a growth audit, where to focus growth effort, why growth has stalled, or wants a quick diagnostic of their growth system.
allowed-tools: Bash, Read, AskUserQuestion
---

# Growth Health Check

Growth behaves like a product, not a sum: Growth = Data x Acquisition x Retention x Pricing. One
weak factor caps everything, so the score is a geometric mean and a zero anywhere scores zero.

## Run it

The CLI ships with this plugin at `../../dist/cli.js`, relative to this skill's base directory.

```bash
node "<skill base>/../../dist/cli.js" health-questions
node "<skill base>/../../dist/cli.js" health-score '{"answers": {"<question id>": 3, "...": 1}}'
```

If the plugin files are not on disk, `npx -y github:maxraza/growth-math <command> '<json>'` runs
the same CLI.

## Steps

1. Run `health-questions` to get the ten questions, each with five answer anchors scored 0 to 4.
2. Ask the questions. Use the anchors as the answer options, in the order given. Ask in small
   batches, and accept "don't know", which scores 0: not knowing is itself a data gap.
3. Run `health-score` with the answers keyed by question id.
4. Report back:
   - the overall score out of 100
   - the four quadrant scores
   - the weakest quadrant, with the `fixFirst` guidance the CLI returns, adapted to what the user
     told you

## How to explain it

- Explain why the weakest quadrant matters more than the average: improving a strong lever
  multiplies a weak one, so the weak one is where effort pays most.
- Turn the fix-first guidance into two or three concrete actions for this business, from their
  answers. Do not invent facts about the business.

## Pitfalls

- It is a self-assessment. Scores reflect the answers, not audited data. Say so in the report.
- Do not let a high overall score hide a quadrant near zero.
