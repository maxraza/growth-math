/**
 * Tests for growth-math. Run: npm test. No test runner, just node:assert.
 */
import assert from "node:assert/strict";
import {
  computeRetention,
  expectedLifetime,
  halfLife,
  improvedChurn,
  isValidChurn,
  ltvProxy,
  survivalCurve,
} from "../src/retention";
import {
  QUESTIONS,
  QUADRANTS,
  overallScore,
  scoreAnswers,
  scoreFromQuadrants,
  weakestQuadrant,
} from "../src/health-score";
import { campaignPosition, computeRoas, isValidRoasInputs } from "../src/roas";
import {
  arcElasticity,
  classify,
  computeElasticity,
  demandLine,
  isExtrapolation,
  pointElasticity,
  profitMaxOnLine,
  profitMaxPrice,
  project,
  projectOnLine,
} from "../src/elasticity";
import { computeLossRatio, isValidLossInputs } from "../src/loss-ratio";
import { MODEL_PRICES, compareModels, computeCost, isValidCostInputs } from "../src/llm-cost";
import { computeVram, kvCacheGib, maxContext, weightsGib } from "../src/vram";

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL ${name}\n       ${(err as Error).message}`);
  }
}
const near = (actual: number, expected: number, tol: number, label = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${label} expected ≈${expected}, got ${actual}`);

console.log("retention");

test("5% churn: half-life ≈ 13.5 months", () => near(halfLife(0.05), 13.5, 0.05));
test("5% churn: expected lifetime 20 months", () => near(expectedLifetime(0.05), 20, 1e-9));
test("5% churn, ARPU 100: LTV proxy 2000", () => near(ltvProxy(0.05, 100), 2000, 1e-6));
test("LTV proxy applies gross margin", () => near(ltvProxy(0.05, 100, 0.8), 1600, 1e-6));
test("4% churn: half-life ≈ 17.0 months", () => near(halfLife(0.04), 17.0, 0.05));

test("computeRetention(5%, ARPU 100) matches the spec scenario", () => {
  const r = computeRetention(0.05, { arpu: 100 });
  assert.ok(r);
  near(r.current.halfLife, 13.5, 0.05, "half-life");
  near(r.current.lifetime, 20, 1e-9, "lifetime");
  near(r.current.ltv ?? NaN, 2000, 1e-6, "ltv");
  near(r.improved.churn, 0.04, 1e-12, "improved churn");
  near(r.improved.halfLife, 17.0, 0.05, "improved half-life");
  near(r.improved.lifetime, 25, 1e-9, "improved lifetime");
  near(r.gain.ltv ?? NaN, 500, 1e-6, "ltv gain");
});

test("no ARPU → LTV is null", () => {
  const r = computeRetention(0.05);
  assert.ok(r);
  assert.equal(r.current.ltv, null);
  assert.equal(r.gain.ltv, null);
});

test("invalid churn (≤0 or ≥100%) returns null", () => {
  for (const c of [0, -0.01, 1, 1.5, NaN, Infinity]) {
    assert.equal(isValidChurn(c), false, `isValidChurn(${c})`);
    assert.equal(computeRetention(c), null, `computeRetention(${c})`);
  }
});

test("−100 bps is floored at 0.1%", () => {
  near(improvedChurn(0.005), 0.001, 1e-12);
  near(improvedChurn(0.01), 0.001, 1e-12);
});

test("survival curve: 13 points, starts at 1, monotonic down", () => {
  const s = survivalCurve(0.05, 12);
  assert.equal(s.length, 13);
  assert.equal(s[0], 1);
  for (let i = 1; i < s.length; i++) assert.ok(s[i] < s[i - 1]);
  near(s[12], Math.pow(0.95, 12), 1e-12);
});

console.log("health score");

test("ten questions: 3 pricing, 3 acquisition, 2 retention, 2 data", () => {
  assert.equal(QUESTIONS.length, 10);
  const count = (q: string) => QUESTIONS.filter((x) => x.quadrant === q).length;
  assert.deepEqual(
    QUADRANTS.map(count),
    [3, 3, 2, 2]
  );
  for (const q of QUESTIONS) assert.equal(q.options.length, 5, q.id);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 10, "unique ids");
});

test("(1, 1, 1, 0.25) → overall 71, weakest = retention", () => {
  const r = scoreFromQuadrants({ pricing: 1, acquisition: 1, retention: 0.25, data: 1 });
  assert.equal(r.overall, 71);
  assert.equal(r.weakest, "retention");
});

test("all perfect → 100; any zero → 0", () => {
  assert.equal(overallScore({ pricing: 1, acquisition: 1, retention: 1, data: 1 }), 100);
  assert.equal(overallScore({ pricing: 1, acquisition: 0, retention: 1, data: 1 }), 0);
});

test("weakest picks the lowest quadrant", () => {
  assert.equal(weakestQuadrant({ pricing: 0.5, acquisition: 0.75, retention: 0.9, data: 0.4 }), "data");
});

test("scoreAnswers maps answers to quadrant means / 4", () => {
  const answers: Record<string, number> = {};
  for (const q of QUESTIONS) answers[q.id] = q.quadrant === "retention" ? 1 : 4;
  const r = scoreAnswers(answers);
  near(r.quadrants.pricing, 1, 1e-12);
  near(r.quadrants.retention, 0.25, 1e-12);
  assert.equal(r.overall, 71);
  assert.equal(r.weakest, "retention");
});

console.log("\nbreak-even roas");

test("price 100, cogs 40, fulfilment 10: margin 50%, break-even ROAS 2", () => {
  const r = computeRoas({ price: 100, cogs: 40, fulfilment: 10 });
  near(r.margin, 0.5, 1e-9);
  near(r.breakEvenRoas, 2, 1e-9);
  near(r.breakEvenCpa, 50, 1e-9);
  assert.equal(r.targetRoas, null);
});
test("fees and other variable costs come off the margin", () => {
  const r = computeRoas({ price: 100, cogs: 40, fulfilment: 10, feeRate: 0.03, otherRate: 0.07 });
  near(r.margin, 0.4, 1e-9);
  near(r.breakEvenRoas, 2.5, 1e-9);
});
test("two orders per customer halve the break-even ROAS on the first order", () => {
  const r = computeRoas({ price: 100, cogs: 40, fulfilment: 10, ordersPerCustomer: 2 });
  near(r.breakEvenRoas, 1, 1e-9);
  near(r.breakEvenCpa, 100, 1e-9);
});
test("a 20% target profit on a 50% margin needs ROAS 3.33", () => {
  const r = computeRoas({ price: 100, cogs: 40, fulfilment: 10, targetProfit: 0.2 });
  near(r.targetRoas!, 1 / 0.3, 1e-9);
  near(r.targetCpa!, 30, 1e-9);
});
test("a target above the margin is unreachable", () => {
  assert.equal(computeRoas({ price: 100, cogs: 40, fulfilment: 10, targetProfit: 0.6 }).targetRoas, null);
});
test("a product that loses money before ads is rejected", () => {
  assert.equal(isValidRoasInputs({ price: 100, cogs: 95, fulfilment: 10 }), false);
  assert.equal(isValidRoasInputs({ price: 100, cogs: 40 }), true);
});
test("campaign at ROAS 2 on a 50% margin breaks even exactly", () => {
  const c = campaignPosition(1000, 2000, 0.5);
  near(c.roas, 2, 1e-9);
  near(c.profit, 0, 1e-9);
});

console.log("\nprice elasticity");

test("midpoint elasticity is the same in both directions", () => {
  near(arcElasticity(10, 100, 12, 80), arcElasticity(12, 80, 10, 100), 1e-12);
});
test("10 to 12 with 100 to 80 units: arc elasticity about -1.22", () => near(arcElasticity(10, 100, 12, 80), -1.2222, 1e-3));
test("same move: point elasticity is -1", () => near(pointElasticity(10, 100, 12, 80), -1, 1e-9));
test("classification by magnitude", () => {
  assert.equal(classify(-1.5), "elastic");
  assert.equal(classify(-0.4), "inelastic");
  assert.equal(classify(-1), "unit elastic");
  assert.equal(classify(0), "perfectly inelastic");
});
test("an elastic price rise loses revenue", () => {
  const r = computeElasticity(10, 100, 12, 80);
  assert.equal(r.kind, "elastic");
  near(r.revenueChange, -0.04, 1e-9);
});
test("projection at unit elasticity keeps revenue flat", () => near(project(-1, 10, 100, 12).revenueChange, 0, 1e-9));
test("projection reports profit when a unit cost is given", () => {
  const p = project(-2, 10, 100, 11, 6);
  near(p.quantity, 100 * Math.pow(1.1, -2), 1e-9);
  near(p.profit!, 5 * 100 * Math.pow(1.1, -2), 1e-9);
});
test("profit-maximising price: cost 6 at elasticity -3 is 9", () => near(profitMaxPrice(-3, 6)!, 9, 1e-9));
test("no profit-maximising price when demand is inelastic", () => assert.equal(profitMaxPrice(-0.8, 6), null));
test("demand line through (10, 100) and (12, 80): slope -10, choke price 20", () => {
  const l = demandLine(10, 100, 12, 80);
  near(l.slope, -10, 1e-9);
  near(l.intercept, 200, 1e-9);
  near(l.chokePrice!, 20, 1e-9);
});
test("the line reproduces both observed points", () => {
  const l = demandLine(10, 100, 12, 80);
  near(projectOnLine(l, 10, 100, 10).quantity, 100, 1e-9);
  near(projectOnLine(l, 10, 100, 12).quantity, 80, 1e-9);
});
test("a price far below the observed ones stays bounded", () => {
  const l = demandLine(500, 1000, 519, 650);
  const p = projectOnLine(l, 500, 1000, 5, 200);
  assert.ok(p.quantity < 11000, `quantity ${p.quantity}`);
  assert.ok(p.profit! < 0);
});
test("quantity is zero at and above the choke price", () => {
  const l = demandLine(10, 100, 12, 80);
  assert.equal(projectOnLine(l, 10, 100, 25).quantity, 0);
});
test("profit on the line peaks halfway between cost and choke price", () => {
  const l = demandLine(10, 100, 12, 80);
  near(profitMaxOnLine(l, 6)!, 13, 1e-9);
  const at = (p: number) => projectOnLine(l, 10, 100, p, 6).profit!;
  assert.ok(at(13) > at(12.5) && at(13) > at(13.5));
});
test("no profit peak when cost is above the choke price or the line slopes up", () => {
  assert.equal(profitMaxOnLine(demandLine(10, 100, 12, 80), 25), null);
  assert.equal(profitMaxOnLine(demandLine(10, 100, 12, 120), 6), null);
});
test("extrapolation is flagged beyond one gap either side of the observed prices", () => {
  assert.equal(isExtrapolation(500, 519, 510), false);
  assert.equal(isExtrapolation(500, 519, 485), false);
  assert.equal(isExtrapolation(500, 519, 5), true);
  assert.equal(isExtrapolation(500, 519, 600), true);
});

console.log("\nloss ratio");

test("earned 1000, losses 600, LAE 50, expenses 300: combined 95%", () => {
  const r = computeLossRatio({ earnedPremium: 1000, incurredLosses: 600, lae: 50, expenses: 300 });
  near(r.lossRatio, 0.6, 1e-9);
  near(r.laeRatio, 0.05, 1e-9);
  near(r.expenseRatio, 0.3, 1e-9);
  near(r.combinedRatio, 0.95, 1e-9);
  near(r.underwritingResult, 50, 1e-9);
  assert.equal(r.expenseBasis, "earned");
});
test("written premium switches the expense ratio to the trade basis", () => {
  const r = computeLossRatio({ earnedPremium: 1000, incurredLosses: 600, lae: 50, expenses: 300, writtenPremium: 1200 });
  near(r.expenseRatio, 0.25, 1e-9);
  near(r.combinedRatio, 0.9, 1e-9);
  assert.equal(r.expenseBasis, "written");
});
test("rate indication: 65% loss and LAE against a 66% permissible ratio", () => {
  const r = computeLossRatio({ earnedPremium: 1000, incurredLosses: 600, lae: 50, expenses: 300, targetCombined: 0.96 });
  near(r.permissibleLossRatio!, 0.66, 1e-9);
  near(r.indicatedRateChange!, 0.65 / 0.66 - 1, 1e-9);
});
test("a target at or below the expense ratio gives no indication", () => {
  const r = computeLossRatio({ earnedPremium: 1000, incurredLosses: 600, expenses: 300, targetCombined: 0.3 });
  assert.equal(r.indicatedRateChange, null);
});
test("zero earned premium is rejected", () => {
  assert.equal(isValidLossInputs({ earnedPremium: 0, incurredLosses: 10 }), false);
});

console.log("\nllm token cost");

const sonnet = { input: 2, cachedInput: 0.1, output: 10 };
test("2,000 in and 500 out at 2 and 10 per million costs 0.009", () => {
  near(computeCost({ inputTokens: 2000, outputTokens: 500, requestsPerDay: 1000 }, sonnet).perRequest, 0.009, 1e-12);
});
test("daily and monthly totals follow the request count", () => {
  const c = computeCost({ inputTokens: 2000, outputTokens: 500, requestsPerDay: 1000 }, sonnet);
  near(c.perDay, 9, 1e-9);
  near(c.perMonth, 270, 1e-9);
});
test("caching 80% of input cuts the input bill", () => {
  const c = computeCost({ inputTokens: 10000, outputTokens: 0, requestsPerDay: 1, cachedShare: 0.8 }, sonnet);
  near(c.perRequest, (2000 * 2 + 8000 * 0.1) / 1e6, 1e-12);
  near(c.perRequestUncached, 0.02, 1e-12);
});
test("batch halves the cost", () => {
  const a = computeCost({ inputTokens: 2000, outputTokens: 500, requestsPerDay: 1 }, sonnet);
  const b = computeCost({ inputTokens: 2000, outputTokens: 500, requestsPerDay: 1, batch: true }, sonnet);
  near(b.perRequest, a.perRequest / 2, 1e-12);
});
test("a model with no cache price ignores the cached share", () => {
  const c = computeCost({ inputTokens: 1000, outputTokens: 0, requestsPerDay: 1, cachedShare: 0.9 }, { input: 1, cachedInput: null, output: 1 });
  near(c.perRequest, 0.001, 1e-12);
});
test("comparison is sorted cheapest first and covers every model", () => {
  const rows = compareModels({ inputTokens: 2000, outputTokens: 500, requestsPerDay: 100 });
  assert.equal(rows.length, MODEL_PRICES.length);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i].cost.perMonth >= rows[i - 1].cost.perMonth);
});
test("every listed price is positive and output is not cheaper than input", () => {
  for (const m of MODEL_PRICES) assert.ok(m.input > 0 && m.output >= m.input, m.id);
});
test("an empty request is rejected", () => {
  assert.equal(isValidCostInputs({ inputTokens: 0, outputTokens: 0, requestsPerDay: 1 }, sonnet), false);
});

console.log("\nvram");

test("8 billion parameters at 8 bits is 8e9 bytes", () => near(weightsGib(8, 8), 8e9 / 1024 ** 3, 1e-9));
test("KV cache: 32 layers, 8,192 tokens, width 1,024, 2 bytes is exactly 1 GiB", () => near(kvCacheGib(32, 8192, 1024, 2), 1, 1e-12));
test("total is weights plus cache plus overhead", () => {
  const r = computeVram({ paramsB: 8, bitsPerWeight: 8, contextTokens: 8192, layers: 32, kvWidth: 1024, kvBytes: 2 });
  near(r.totalGib, r.weightsGib + 1 + r.overheadGib, 1e-9);
  assert.equal(r.smallestCardGb, 12);
});
test("a file size replaces the weights estimate", () => {
  const r = computeVram({ paramsB: 8, bitsPerWeight: 8, contextTokens: 8192, layers: 32, kvWidth: 1024, kvBytes: 2, fileSizeGb: 5 });
  near(r.weightsGib, 5e9 / 1024 ** 3, 1e-9);
  assert.equal(r.weightsFromFile, true);
});
test("a model too large for every listed card reports no fit", () => {
  const r = computeVram({ paramsB: 400, bitsPerWeight: 8, contextTokens: 8192, layers: 32, kvWidth: 1024, kvBytes: 2 });
  assert.equal(r.smallestCardGb, null);
});
test("max context is a multiple of 1,024 and fits the card", () => {
  const i = { paramsB: 8, bitsPerWeight: 4.85, contextTokens: 8192, layers: 32, kvWidth: 1024, kvBytes: 2 };
  const ctx = maxContext(i, 8);
  assert.equal(ctx % 1024, 0);
  assert.ok(computeVram({ ...i, contextTokens: ctx }).totalGib <= 8 * 0.95 + 1e-9);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
