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
export declare const PRICES_AS_OF = "2026-12-06";
export declare const PRICE_SOURCES: readonly [{
    readonly vendor: "Anthropic";
    readonly url: "https://platform.claude.com/docs/en/about-claude/pricing";
}, {
    readonly vendor: "OpenAI";
    readonly url: "https://developers.openai.com/api/docs/pricing";
}, {
    readonly vendor: "Google";
    readonly url: "https://ai.google.dev/gemini-api/docs/pricing";
}, {
    readonly vendor: "DeepInfra";
    readonly url: "https://deepinfra.com/pricing";
}];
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
export declare const MODEL_PRICES: readonly ModelPrice[];
export type CostInputs = {
    inputTokens: number;
    outputTokens: number;
    requestsPerDay: number;
    /** Share of input tokens read from cache, 0 to 1. */
    cachedShare?: number;
    /** Apply the 50% batch discount. */
    batch?: boolean;
};
export type Prices = {
    input: number;
    cachedInput: number | null;
    output: number;
};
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
export declare const DAYS_PER_MONTH = 30;
export declare function isValidCostInputs(i: CostInputs, p: Prices): boolean;
export declare function computeCost(i: CostInputs, p: Prices): CostResult;
/** The same workload priced on every model in the table, cheapest first. */
export declare function compareModels(i: CostInputs, models?: readonly ModelPrice[]): {
    model: ModelPrice;
    cost: CostResult;
}[];
