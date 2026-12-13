// Runs every CLI command against the built dist/ and checks a known value from each.
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const cli = new URL("../dist/cli.js", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const run = (cmd, input) => JSON.parse(execFileSync(process.execPath, [cli, cmd, JSON.stringify(input ?? {})], { encoding: "utf8" }));
const near = (a, b, tol, label) => assert.ok(Math.abs(a - b) <= tol, `${label}: expected ~${b}, got ${a}`);

let n = 0;
const ok = (label, fn) => { fn(); n++; console.log(`  ok   cli ${label}`); };

ok("retention", () => near(run("retention", { churn: 0.05, arpu: 100 }).current.halfLife, 13.51, 0.01, "half-life"));
ok("retention-curve", () => assert.equal(run("retention-curve", { churn: 0.05, months: 6 }).survival.length, 7));
ok("elasticity", () => assert.ok(run("elasticity", { p1: 100, q1: 1000, p2: 110, q2: 920 }).arc < 0));
ok("elasticity-project", () => assert.equal(run("elasticity-project", { p1: 100, q1: 1000, p2: 110, q2: 920, price: 130, unitCost: 40 }).extrapolation, true));
ok("roas", () => near(run("roas", { price: 100, cogs: 40, fulfilment: 10 }).breakEvenRoas, 2, 1e-9, "break-even ROAS"));
ok("campaign", () => assert.equal(run("campaign", { spend: 5000, revenue: 12000, margin: 0.4 }).aboveBreakEven, false));
ok("health-questions", () => assert.equal(run("health-questions").questions.length, 10));
ok("health-score", () => assert.equal(run("health-score", { answers: {} }).overall, 0));
ok("llm-prices", () => assert.ok(run("llm-prices").models.length > 0));
ok("llm-cost", () => {
  const id = run("llm-prices").models[0].id;
  assert.ok(run("llm-cost", { model: id, inputTokens: 1000, outputTokens: 100, requestsPerDay: 10 }).perMonth > 0);
});
ok("llm-compare", () => assert.ok(run("llm-compare", { inputTokens: 1000, outputTokens: 100, requestsPerDay: 10 }).ranking.length > 1));
ok("vram", () => assert.ok(run("vram", { paramsB: 8, bitsPerWeight: 4.85, contextTokens: 8192, layers: 32, kvWidth: 1024, kvBytes: 2 }).totalGib > 4));
ok("vram-max-context", () => assert.equal(run("vram-max-context", { paramsB: 8, bitsPerWeight: 4.85, layers: 32, kvWidth: 1024, kvBytes: 2, cardGb: 8 }).maxContextTokens % 1024, 0));
ok("loss-ratio", () => near(run("loss-ratio", { earnedPremium: 1000, incurredLosses: 600 }).lossRatio, 0.6, 1e-9, "loss ratio"));
ok("earning", () => near(run("earning", { premium: 1200, inception: "2026-01-01" }).totals.earned, 1200, 1e-6, "earned"));
ok("bad input exits non-zero", () => assert.throws(() => execFileSync(process.execPath, [cli, "retention", '{"churn": 2}'], { stdio: "pipe" })));

console.log(`\n${n} cli checks passed`);
