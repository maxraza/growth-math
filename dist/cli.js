#!/usr/bin/env node
/**
 * growth-math CLI. One command per calculation, JSON in, JSON out, so a person, a script or an
 * AI agent gets the same numbers.
 *
 *   growth-math <command> '<json>'
 *   echo '<json>' | growth-math <command>
 *   growth-math help
 *
 * Exit code 0 with a JSON result, or 1 with {"error": "..."} on stderr.
 */
import { readFileSync } from "node:fs";
import * as retention from "./retention.js";
import * as elasticity from "./elasticity.js";
import * as roas from "./roas.js";
import * as health from "./health-score.js";
import * as llm from "./llm-cost.js";
import * as vram from "./vram.js";
import * as loss from "./loss-ratio.js";
import * as earning from "./earning.js";
const num = (a, k) => {
    const v = a[k];
    if (typeof v !== "number" || !Number.isFinite(v))
        throw new Error(`"${k}" must be a number`);
    return v;
};
const fail = (msg) => {
    throw new Error(msg);
};
const COMMANDS = {
    retention: {
        usage: '{"churn": 0.05, "arpu": 100, "grossMargin": 0.8}  monthly churn as a fraction; arpu and grossMargin optional',
        run: (a) => retention.computeRetention(num(a, "churn"), { arpu: a.arpu, grossMargin: a.grossMargin }) ??
            fail("churn must be between 0 and 1 (exclusive), as a fraction"),
    },
    "retention-curve": {
        usage: '{"churn": 0.05, "months": 24}',
        run: (a) => {
            if (!retention.isValidChurn(num(a, "churn")))
                fail("churn must be between 0 and 1 (exclusive)");
            return { churn: a.churn, survival: retention.survivalCurve(a.churn, a.months ?? 12) };
        },
    },
    elasticity: {
        usage: '{"p1": 100, "q1": 1000, "p2": 110, "q2": 920}  two observed price and quantity points',
        run: (a) => {
            const [p1, q1, p2, q2] = ["p1", "q1", "p2", "q2"].map((k) => num(a, k));
            if (!elasticity.isValidObservation(p1, q1, p2, q2))
                fail("need two different positive prices and positive quantities");
            return elasticity.computeElasticity(p1, q1, p2, q2);
        },
    },
    "elasticity-project": {
        usage: '{"p1": 100, "q1": 1000, "p2": 110, "q2": 920, "price": 120, "unitCost": 40}  projects on the line through the two points',
        run: (a) => {
            const [p1, q1, p2, q2, price] = ["p1", "q1", "p2", "q2", "price"].map((k) => num(a, k));
            if (!elasticity.isValidObservation(p1, q1, p2, q2))
                fail("need two different positive prices and positive quantities");
            const line = elasticity.demandLine(p1, q1, p2, q2);
            return {
                projection: elasticity.projectOnLine(line, p1, q1, price, a.unitCost),
                extrapolation: elasticity.isExtrapolation(p1, p2, price),
                profitMaxPrice: a.unitCost !== undefined ? elasticity.profitMaxOnLine(line, num(a, "unitCost")) : null,
            };
        },
    },
    roas: {
        usage: '{"price": 100, "cogs": 40, "fulfilment": 10, "feeRate": 0.03, "otherRate": 0.02, "ordersPerCustomer": 1, "targetProfit": 0.1}',
        run: (a) => {
            const i = a;
            if (!roas.isValidRoasInputs(i))
                fail("inputs leave no positive contribution per order, or are out of range");
            return roas.computeRoas(i);
        },
    },
    campaign: {
        usage: '{"spend": 5000, "revenue": 12000, "margin": 0.4}  is a campaign above break-even?',
        run: (a) => roas.campaignPosition(num(a, "spend"), num(a, "revenue"), num(a, "margin")),
    },
    "health-questions": {
        usage: "{}  the ten Growth Health Score questions with their 0 to 4 answer anchors",
        run: () => ({ questions: health.QUESTIONS }),
    },
    "health-score": {
        usage: '{"answers": {"<question id>": 0-4, ...}}  missing answers count as 0',
        run: (a) => {
            const r = health.scoreAnswers(a.answers ?? fail('"answers" is required'));
            return { ...r, fixFirst: health.FIX_FIRST[r.weakest] };
        },
    },
    "llm-prices": {
        usage: "{}  the dated list price table (USD per million tokens)",
        run: () => ({ asOf: llm.PRICES_AS_OF, sources: llm.PRICE_SOURCES, models: llm.MODEL_PRICES }),
    },
    "llm-cost": {
        usage: '{"model": "claude-sonnet-5-5", "inputTokens": 3000, "outputTokens": 500, "requestsPerDay": 10000, "cachedShare": 0.6, "batch": false}  or pass "prices": {"input", "cachedInput", "output"} in place of model',
        run: (a) => {
            const listed = a.prices ? undefined : llm.MODEL_PRICES.find((m) => m.id === a.model);
            const prices = a.prices ?? listed ?? fail(`unknown model "${a.model}"; run llm-prices`);
            // A listed model without a batch price never gets the batch discount.
            const i = { ...a, batch: Boolean(a.batch) && (listed ? listed.batch : true) };
            if (!llm.isValidCostInputs(i, prices))
                fail("token counts and requests must be non-negative, cachedShare 0 to 1");
            return { asOf: llm.PRICES_AS_OF, ...llm.computeCost(i, prices) };
        },
    },
    "llm-compare": {
        usage: '{"inputTokens": 3000, "outputTokens": 500, "requestsPerDay": 10000, "cachedShare": 0.6}  every model, cheapest first',
        run: (a) => ({
            asOf: llm.PRICES_AS_OF,
            ranking: llm.compareModels(a).map(({ model, cost }) => ({ id: model.id, perMonth: cost.perMonth, perRequest: cost.perRequest })),
        }),
    },
    vram: {
        usage: '{"paramsB": 8, "bitsPerWeight": 4.85, "contextTokens": 8192, "layers": 32, "kvWidth": 1024, "kvBytes": 2, "fileSizeGb": 4.9}  fileSizeGb optional',
        run: (a) => {
            const i = a;
            if (!vram.isValidVramInputs(i))
                fail("all sizes must be positive numbers");
            return vram.computeVram(i);
        },
    },
    "vram-max-context": {
        usage: '{"paramsB": 8, "bitsPerWeight": 4.85, "layers": 32, "kvWidth": 1024, "kvBytes": 2, "cardGb": 16}',
        run: (a) => ({ cardGb: num(a, "cardGb"), maxContextTokens: vram.maxContext({ contextTokens: 1024, ...a }, a.cardGb) }),
    },
    "loss-ratio": {
        usage: '{"earnedPremium": 1000000, "incurredLosses": 620000, "lae": 50000, "expenses": 280000, "writtenPremium": 1100000, "targetCombined": 0.95}',
        run: (a) => {
            const i = a;
            if (!loss.isValidLossInputs(i))
                fail("earnedPremium must be positive and amounts non-negative");
            return loss.computeLossRatio(i);
        },
    },
    earning: {
        usage: '{"premium": 1200, "inception": "2026-03-15", "cancellation": null}  one annual policy, ISO dates',
        run: (a) => {
            const r = earning.computeEarning(a);
            return earning.isEarningError(r) ? fail(r.error) : r;
        },
    },
};
function help() {
    const rows = Object.entries(COMMANDS).map(([name, c]) => `  ${name.padEnd(19)} ${c.usage}`);
    return ["growth-math <command> '<json>'   (or pipe the JSON on stdin)", "", "Commands:", ...rows].join("\n");
}
function readInput(arg) {
    let text = arg;
    if (text === undefined && !process.stdin.isTTY)
        text = readFileSync(0, "utf8");
    if (!text || !text.trim())
        return {};
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
        throw new Error("input must be a JSON object");
    return parsed;
}
const [name, arg] = process.argv.slice(2);
if (!name || name === "help" || name === "--help" || name === "-h") {
    console.log(help());
    process.exit(0);
}
const cmd = COMMANDS[name];
if (!cmd) {
    console.error(JSON.stringify({ error: `unknown command "${name}"`, commands: Object.keys(COMMANDS) }));
    process.exit(1);
}
try {
    console.log(JSON.stringify(cmd.run(readInput(arg)), null, 2));
}
catch (err) {
    console.error(JSON.stringify({ error: err.message, usage: cmd.usage }));
    process.exit(1);
}
