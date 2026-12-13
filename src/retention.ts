/**
 * Retention Half-Life maths. Pure functions, no I/O, safe to import anywhere.
 *
 * Model:
 *   - monthly churn c, constant across the cohort's life
 *   - survival S(t) = (1 − c)^t
 *   - half-life = ln(0.5) / ln(1 − c) months
 *   - expected lifetime ≈ 1 / c months
 *   - LTV proxy = ARPU × (1 / c) × (gross margin, if given)
 *   - delta scenario: c − 0.01, floored at 0.1%
 *
 * All rates are fractions (0.05 = 5%), not percentages.
 */

export const DELTA_BPS = 0.01;
export const MIN_CHURN = 0.001;

export function isValidChurn(c: number): boolean {
  return Number.isFinite(c) && c > 0 && c < 1;
}

export function survival(c: number, months: number): number {
  return Math.pow(1 - c, months);
}

export function halfLife(c: number): number {
  return Math.log(0.5) / Math.log(1 - c);
}

export function expectedLifetime(c: number): number {
  return 1 / c;
}

export function ltvProxy(c: number, arpu: number, grossMargin?: number): number {
  const margin = grossMargin === undefined ? 1 : grossMargin;
  return arpu * expectedLifetime(c) * margin;
}

export function improvedChurn(c: number, delta = DELTA_BPS): number {
  return Math.max(c - delta, MIN_CHURN);
}

/** Survival at months 0..n inclusive. */
export function survivalCurve(c: number, months = 12): number[] {
  return Array.from({ length: months + 1 }, (_, t) => survival(c, t));
}

export type RetentionSnapshot = {
  churn: number;
  halfLife: number;
  lifetime: number;
  ltv: number | null;
  retainedAt12: number;
};

export type RetentionResult = {
  current: RetentionSnapshot;
  improved: RetentionSnapshot;
  gain: { halfLife: number; lifetime: number; ltv: number | null; retainedAt12: number };
};

function snapshot(c: number, arpu?: number, grossMargin?: number): RetentionSnapshot {
  return {
    churn: c,
    halfLife: halfLife(c),
    lifetime: expectedLifetime(c),
    ltv: arpu !== undefined && arpu > 0 ? ltvProxy(c, arpu, grossMargin) : null,
    retainedAt12: survival(c, 12),
  };
}

/**
 * Everything the calculator shows. Returns null for invalid churn
 * (≤0 or ≥1) so the UI can show a validation message instead of numbers.
 */
export function computeRetention(
  c: number,
  opts: { arpu?: number; grossMargin?: number } = {}
): RetentionResult | null {
  if (!isValidChurn(c)) return null;
  const gm =
    opts.grossMargin !== undefined && opts.grossMargin > 0 && opts.grossMargin <= 1
      ? opts.grossMargin
      : undefined;
  const current = snapshot(c, opts.arpu, gm);
  const improved = snapshot(improvedChurn(c), opts.arpu, gm);
  return {
    current,
    improved,
    gain: {
      halfLife: improved.halfLife - current.halfLife,
      lifetime: improved.lifetime - current.lifetime,
      ltv: current.ltv !== null && improved.ltv !== null ? improved.ltv - current.ltv : null,
      retainedAt12: improved.retainedAt12 - current.retainedAt12,
    },
  };
}
