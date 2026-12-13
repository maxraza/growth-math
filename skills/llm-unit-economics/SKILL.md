---
name: llm-unit-economics
description: Price an LLM workload per request, day, month and year from token counts, cache share and batch use, compare the same workload across models, and size the GPU memory (VRAM) needed to run a model locally, using the tested growth-math library and its dated list-price table. Use when someone asks what an AI feature will cost to run, which model is cheapest for a workload, what prompt caching or batch saves, whether a model fits on their GPU, or how much context fits on a card.
allowed-tools: Bash, Read, WebFetch
---

# LLM unit economics

Cost to serve is the number AI pricing decisions rest on. Compute it from the workload.

## Run it

The CLI ships with this plugin at `../../dist/cli.js`, relative to this skill's base directory.

```bash
node "<skill base>/../../dist/cli.js" llm-prices
node "<skill base>/../../dist/cli.js" llm-cost '{"model": "<id from llm-prices>", "inputTokens": 3000, "outputTokens": 500, "requestsPerDay": 10000, "cachedShare": 0.6}'
node "<skill base>/../../dist/cli.js" llm-compare '{"inputTokens": 3000, "outputTokens": 500, "requestsPerDay": 10000, "cachedShare": 0.6}'
node "<skill base>/../../dist/cli.js" vram '{"paramsB": 8, "bitsPerWeight": 4.85, "contextTokens": 8192, "layers": 32, "kvWidth": 1024, "kvBytes": 2}'
node "<skill base>/../../dist/cli.js" vram-max-context '{"paramsB": 8, "bitsPerWeight": 4.85, "layers": 32, "kvWidth": 1024, "kvBytes": 2, "cardGb": 16}'
```

If the plugin files are not on disk, `npx -y github:maxraza/growth-math <command> '<json>'` runs
the same CLI.

## Prices are dated

`llm-prices` returns `asOf` and the vendor pricing pages it was copied from. Always state the
date. If it is more than a couple of months old, or the user names a model that is not in the
table, check the vendor's pricing page and pass current numbers with `"prices": {"input",
"cachedInput", "output"}` (USD per million tokens) in place of `model`.

## API cost inputs

`inputTokens` and `outputTokens` per request, `requestsPerDay`, optional `cachedShare` (share of
input read from cache, 0 to 1) and `batch` (applies the 50% batch discount where the model has
one). Not modelled: cache writes, long-context tiers, regional multipliers and tool fees. Say so
when they could matter.

## VRAM inputs

`paramsB` (parameters on the GPU, billions), `bitsPerWeight` (about 4.85 for Q4_K_M, 8.5 for
Q8_0, 16 for F16), `contextTokens`, `layers`, `kvWidth` (hidden size, or hidden x KV heads / heads
with grouped-query attention) and `kvBytes` (2 for an F16 cache, 1 for Q8). Pass `fileSizeGb` to
use the real model file size in place of the weights estimate. Take architecture numbers from the
model's config file, not from memory.

## How to explain it

1. Give cost per request and per month, and the share that is output tokens: output is usually
   where the money goes.
2. Show what caching or batch would save on this workload.
3. For pricing work, turn cost per request into cost per customer at heavy, typical and light
   usage. Heavy users are where flat pricing breaks.
4. For VRAM, give the total, the smallest card it fits with headroom, and the largest context
   that fits the user's card.

## Pitfalls

- The VRAM figure is an estimate: engines reserve extra compute buffers that grow with batch size,
  and vision or speech encoders add weights.
- List prices are not negotiated prices.
