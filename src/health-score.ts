/**
 * Growth Health Score. Pure scoring logic plus the question bank.
 *
 * Model:
 *   - ten questions: 3 Pricing, 3 Acquisition, 2 Retention, 2 Data
 *   - each answer is 0 to 4
 *   - quadrant score = mean(answers) / 4  → 0..1
 *   - overall = round(100 × geometric mean of the four quadrant scores)
 *   - the weakest quadrant is the "fix first" call
 *
 * The equation is multiplicative, so one weak factor caps everything.
 * A zero anywhere gives an overall of zero. That is the point.
 */

export type Quadrant = "pricing" | "acquisition" | "retention" | "data";

export const QUADRANTS: Quadrant[] = ["pricing", "acquisition", "retention", "data"];

export const QUADRANT_LABEL: Record<Quadrant, string> = {
  pricing: "Pricing",
  acquisition: "Acquisition",
  retention: "Retention",
  data: "Data Infrastructure",
};

export type Question = {
  id: string;
  quadrant: Quadrant;
  prompt: string;
  /** Five anchors, index = score 0..4. */
  options: [string, string, string, string, string];
};

export const QUESTIONS: Question[] = [
  // ---- Pricing (3) ----
  {
    id: "pricing-last-change",
    quadrant: "pricing",
    prompt: "When did you last change a price on purpose, and measure what happened?",
    options: [
      "Never. The price is the price.",
      "Over a year ago, and nobody tracked the effect.",
      "In the last year, but we judged it on gut feel.",
      "In the last year, with a before/after read on conversion and revenue.",
      "We run pricing tests routinely and have a calendar for them.",
    ],
  },
  {
    id: "pricing-willingness",
    quadrant: "pricing",
    prompt: "How do you know what your best customers would be willing to pay?",
    options: [
      "We don't. We priced off competitors.",
      "Anecdotes from sales calls.",
      "One survey or interview round, some time ago.",
      "Recurring willingness-to-pay research, split by segment.",
      "Research plus observed behaviour from tests, tiers and discount data.",
    ],
  },
  {
    id: "pricing-discounting",
    quadrant: "pricing",
    prompt: "Who can give a discount, and does anyone review what it cost?",
    options: [
      "Anyone, for any reason, and nobody looks.",
      "Sales decides; finance sees it at month end.",
      "There are rules, but they're bent most quarters.",
      "Clear guardrails, with exceptions logged.",
      "Discounts are priced like a product: rules, approvals, and a margin report.",
    ],
  },

  // ---- Acquisition (3) ----
  {
    id: "acq-payback",
    quadrant: "acquisition",
    prompt: "Do you know CAC payback by channel, not just blended?",
    options: [
      "We don't track CAC.",
      "Blended CAC only, roughly.",
      "Per channel, but attribution is guesswork.",
      "Per channel, with payback months, reviewed monthly.",
      "Per channel and per segment, and budget moves on it.",
    ],
  },
  {
    id: "acq-concentration",
    quadrant: "acquisition",
    prompt: "If your best channel shut off tomorrow, what would happen?",
    options: [
      "We'd stop growing. It's most of our volume.",
      "We'd lose most new customers for a quarter or more.",
      "Painful, but a second channel would carry some of it.",
      "Two or three channels each carry real weight.",
      "We'd shift budget within weeks; no channel is a single point of failure.",
    ],
  },
  {
    id: "acq-experiments",
    quadrant: "acquisition",
    prompt: "How many acquisition experiments shipped last quarter with a written hypothesis?",
    options: [
      "None.",
      "One or two, mostly launched without a hypothesis.",
      "A handful, with hypotheses but no shared readout.",
      "A steady cadence with a readout per test.",
      "A backlog ranked by expected value, and a weekly review that kills losers fast.",
    ],
  },

  // ---- Retention (2) ----
  {
    id: "ret-cohorts",
    quadrant: "retention",
    prompt: "Can you pull a cohort retention curve right now, without filing a ticket?",
    options: [
      "We don't measure retention by cohort.",
      "Someone could build one, given a week.",
      "There's a dashboard, but nobody trusts it.",
      "Yes, trusted and reviewed monthly.",
      "Yes, cut by acquisition channel, plan and first-week behaviour.",
    ],
  },
  {
    id: "ret-early-signal",
    quadrant: "retention",
    prompt: "Do you know which early behaviour predicts that a customer stays?",
    options: [
      "No idea.",
      "We have a hunch.",
      "We found a correlation once and didn't act on it.",
      "We know the signal, and onboarding is built around it.",
      "We know it, steer onboarding to it, and intervene when an account goes quiet.",
    ],
  },

  // ---- Data (2) ----
  {
    id: "data-one-number",
    quadrant: "data",
    prompt: "Ask three teams for last month's revenue. How many different answers do you get?",
    options: [
      "Three, and an argument.",
      "Two, after a day of reconciling.",
      "One, but it takes a few days.",
      "One, from a shared source, same day.",
      "One, self-serve, with definitions written down.",
    ],
  },
  {
    id: "data-loop",
    quadrant: "data",
    prompt: "How long from 'we shipped a change' to 'we know if it worked'?",
    options: [
      "We usually never find out.",
      "A quarter or more.",
      "A month, if someone chases it.",
      "Two weeks, with a standard readout.",
      "Days. Instrumentation ships with the change.",
    ],
  },
];

export const FIX_FIRST: Record<Quadrant, string[]> = {
  pricing: [
    "Pricing is the cheapest lever you're not pulling. A price change costs nothing to ship, touches every future customer, and drops straight to margin. Most teams leave it alone because changing it feels risky, and the cost of never testing it is invisible.",
    "Start small and boring. Pick one segment, write down what you expect conversion and revenue per account to do, change one thing (the anchor, the tier boundary, the discount ceiling), and read it after a full cycle. The goal for the first 90 days isn't the perfect price. It's a team that's allowed to move it and knows how to read the result.",
  ],
  acquisition: [
    "You're buying growth without a receipt. When CAC is blended and payback isn't known per channel, budget follows habit and whoever argues loudest. The usual pattern is one channel quietly carrying the business while another quietly loses money.",
    "Get to channel-level payback before anything else, even if the attribution is rough. Then cap the share any single channel can hold and run a small number of experiments with written hypotheses. Fewer, better-read tests beat a busy calendar.",
  ],
  retention: [
    "Retention is the multiplier on everything upstream. Every point of monthly churn you tolerate quietly taxes your acquisition spend and your pricing power. The leak compounds, so a small fix is worth more than it looks on a slide.",
    "Build the cohort curve first. Then find the early behaviour that separates customers who stay from customers who leave, and rebuild onboarding to push people toward it. Don't start with win-back campaigns. Fix the first thirty days and the rest of the curve moves with it.",
  ],
  data: [
    "Your data layer is the bottleneck on every other quadrant. If the team can't agree on one revenue number, or learns whether a change worked a quarter later, then pricing, acquisition and retention work is all guesswork with extra steps.",
    "Don't buy a new tool. Write down ten metric definitions, pick one source of truth for each, and make every shipped change carry its own instrumentation. The target is a feedback loop measured in days. Every other lever gets faster once that's in place.",
  ],
};

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export type QuadrantScores = Record<Quadrant, number>;

export type HealthResult = {
  quadrants: QuadrantScores;
  overall: number;
  weakest: Quadrant;
};

/** Geometric mean of the four quadrant scores (0..1) → 0..100, rounded. */
export function overallScore(q: QuadrantScores): number {
  const values = QUADRANTS.map((k) => Math.min(Math.max(q[k], 0), 1));
  if (values.some((v) => v === 0)) return 0;
  const gm = Math.pow(values.reduce((a, b) => a * b, 1), 1 / values.length);
  return Math.round(100 * gm);
}

/** Lowest quadrant; ties resolve in QUADRANTS order. */
export function weakestQuadrant(q: QuadrantScores): Quadrant {
  return QUADRANTS.reduce((min, k) => (q[k] < q[min] ? k : min), QUADRANTS[0]);
}

export function scoreFromQuadrants(q: QuadrantScores): HealthResult {
  return { quadrants: q, overall: overallScore(q), weakest: weakestQuadrant(q) };
}

/**
 * answers: question id → 0..4. Missing answers count as 0.
 */
export function scoreAnswers(
  answers: Record<string, number>,
  questions: Question[] = QUESTIONS
): HealthResult {
  const sums: Record<Quadrant, { total: number; n: number }> = {
    pricing: { total: 0, n: 0 },
    acquisition: { total: 0, n: 0 },
    retention: { total: 0, n: 0 },
    data: { total: 0, n: 0 },
  };
  for (const q of questions) {
    const raw = answers[q.id];
    const v = Number.isFinite(raw) ? Math.min(Math.max(Math.round(raw), 0), 4) : 0;
    sums[q.quadrant].total += v;
    sums[q.quadrant].n += 1;
  }
  const quadrants = Object.fromEntries(
    QUADRANTS.map((k) => [k, sums[k].n ? sums[k].total / sums[k].n / 4 : 0])
  ) as QuadrantScores;
  return scoreFromQuadrants(quadrants);
}
