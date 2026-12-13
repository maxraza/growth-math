/**
 * LLM API token cost. Pure functions plus a dated list price table.
 *
 *   cost per request = (uncached input x input price
 *                       + cached input x cache-read price
 *                       + output x output price) / 1,000,000
 *
 * Batch processing halves the token prices where a vendor offers it. Cache writes, long-context
 * tiers, regional multipliers and tool fees are not modelled: this is the steady-state cost of a
 * request whose cached prefix is already warm.
 *
 * Prices are USD per million tokens, list price, standard tier, copied from each vendor's
 * pricing page on the date in PRICES_AS_OF. They change often: the calculator lets the visitor
 * overwrite every price, and this table should be re-read from the sources when it is updated.
 */

export const PRICES_AS_OF = "2026-12-06";

export const PRICE_SOURCES = [
  { vendor: "Anthropic", url: "https://platform.claude.com/docs/en/about-claude/pricing" },
  { vendor: "OpenAI", url: "https://developers.openai.com/api/docs/pricing" },
  { vendor: "Google", url: "https://ai.google.dev/gemini-api/docs/pricing" },
  { vendor: "DeepInfra", url: "https://deepinfra.com/pricing" },
] as const;

export type ModelPrice = {
  id: string;
  vendor: string;
  name: string;
  /** USD per million tokens. */
  input: number;
  cachedInput: number | null;
  output: number;
  /** True where the vendor lists a 50% batch price for this model. */
  batch: boolean;
  note?: string;
};

export const MODEL_PRICES: readonly ModelPrice[] = [
  { id: "claude-fable-5-2", vendor: "Anthropic", name: "Claude Fable 5.2", input: 8, cachedInput: 0.2, output: 40, batch: true },
  { id: "claude-opus-5-5", vendor: "Anthropic", name: "Claude Opus 5.5", input: 4, cachedInput: 0.2, output: 20, batch: true },
  { id: "claude-sonnet-5-5", vendor: "Anthropic", name: "Claude Sonnet 5.5", input: 2, cachedInput: 0.1, output: 10, batch: true },
  {
    id: "claude-haiku-5-5",
    vendor: "Anthropic",
    name: "Claude Haiku 5.5",
    input: 0.1,
    cachedInput: 0.01,
    output: 0.5,
    batch: true,
    note: "Price for prompts up to 100,000 tokens; longer prompts are priced higher.",
  },
  { id: "gpt-6-2-astra", vendor: "OpenAI", name: "gpt-6.2-astra", input: 8, cachedInput: 0.4, output: 40, batch: true },
  { id: "gpt-6-2-sol", vendor: "OpenAI", name: "gpt-6.2-sol", input: 2, cachedInput: 0.1, output: 10, batch: true },
  { id: "gpt-6-1-terra", vendor: "OpenAI", name: "gpt-6.1-terra", input: 1, cachedInput: 0.05, output: 5, batch: true },
  { id: "gpt-6-luna", vendor: "OpenAI", name: "gpt-6-luna", input: 0.1, cachedInput: 0.01, output: 0.5, batch: true },
  { id: "gemini-4-carbon", vendor: "Google", name: "Gemini 4 Carbon", input: 4, cachedInput: 0.2, output: 20, batch: true },
  { id: "gemini-4-neon", vendor: "Google", name: "Gemini 4 Neon", input: 3, cachedInput: 0.15, output: 15, batch: true },
  { id: "gemini-4-hydrogen", vendor: "Google", name: "Gemini 4 Hydrogen", input: 1.5, cachedInput: 0.075, output: 7.5, batch: true },
  {
    id: "gemini-3-5-flash-lite",
    vendor: "Google",
    name: "Gemini 3.5 Flash-Lite",
    input: 0.3,
    cachedInput: 0.03,
    output: 2.5,
    batch: true,
  },
  {
    id: "gemma-4-26b-deepinfra",
    vendor: "DeepInfra",
    name: "Gemma 4 26B A4B (hosted open weights)",
    input: 0.07,
    cachedInput: null,
    output: 0.34,
    batch: false,
  },
  {
    id: "llama-3-3-70b-deepinfra",
    vendor: "DeepInfra",
    name: "Llama 3.3 70B Turbo (hosted open weights)",
    input: 0.1,
    cachedInput: null,
    output: 0.32,
    batch: false,
  },
];

export type CostInputs = {
  inputTokens: number;
  outputTokens: number;
  requestsPerDay: number;
  /** Share of input tokens read from cache, 0 to 1. */
  cachedShare?: number;
  /** Apply the 50% batch discount. */
  batch?: boolean;
};

export type Prices = { input: number; cachedInput: number | null; output: number };

export type CostResult = {
  perRequest: number;
  perDay: number;
  perMonth: number;
  perYear: number;
  /** Share of the per-request cost that is output tokens. */
  outputShare: number;
  /** What the same request costs with no cache reads, for the saving. */
  perRequestUncached: number;
};

export const DAYS_PER_MONTH = 30;

export function isValidCostInputs(i: CostInputs, p: Prices): boolean {
  const nums = [i.inputTokens, i.outputTokens, i.requestsPerDay, p.input, p.output];
  if (!nums.every((n) => Number.isFinite(n) && n >= 0)) return false;
  const share = i.cachedShare ?? 0;
  if (!(share >= 0 && share <= 1)) return false;
  if (p.cachedInput !== null && !(Number.isFinite(p.cachedInput) && p.cachedInput >= 0)) return false;
  return i.inputTokens + i.outputTokens > 0;
}

export function computeCost(i: CostInputs, p: Prices): CostResult {
  const discount = i.batch ? 0.5 : 1;
  // A model with no cache price reads every input token at the full rate.
  const share = p.cachedInput === null ? 0 : (i.cachedShare ?? 0);
  const inputCost = (i.inputTokens * (1 - share) * p.input + i.inputTokens * share * (p.cachedInput ?? 0)) / 1e6;
  const outputCost = (i.outputTokens * p.output) / 1e6;
  const perRequest = (inputCost + outputCost) * discount;
  const perRequestUncached = ((i.inputTokens * p.input) / 1e6 + outputCost) * discount;
  const perDay = perRequest * i.requestsPerDay;
  return {
    perRequest,
    perDay,
    perMonth: perDay * DAYS_PER_MONTH,
    perYear: perDay * 365,
    outputShare: perRequest > 0 ? (outputCost * discount) / perRequest : 0,
    perRequestUncached,
  };
}

/** The same workload priced on every model in the table, cheapest first. */
export function compareModels(i: CostInputs, models: readonly ModelPrice[] = MODEL_PRICES) {
  return models
    .map((m) => ({ model: m, cost: computeCost({ ...i, batch: i.batch && m.batch }, m) }))
    .sort((a, b) => a.cost.perMonth - b.cost.perMonth);
}
