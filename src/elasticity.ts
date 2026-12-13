/**
 * Price elasticity of demand. Pure functions, no I/O.
 *
 *   arc (midpoint) elasticity = (dQ / mean Q) / (dP / mean P)
 *   point elasticity          = (dQ / Q1) / (dP / P1)
 *
 * The midpoint form gives the same answer whichever way the price moved, so it is the default.
 * Demand is elastic when |E| > 1 (a price rise loses revenue) and inelastic when |E| < 1.
 *
 * Testing another price uses the straight line through the two observed points, not a
 * constant-elasticity curve. An elasticity measured from one small move explodes when it is
 * applied far from that move (a large elasticity raised to the power of a big price change),
 * while a straight line stays bounded: quantity falls to zero at the choke price and cannot go
 * below it. On that line, with a unit cost c, profit peaks halfway between c and the choke price.
 *
 * The constant-elasticity helpers are kept for small moves around a known point.
 */

export type ElasticityKind = "elastic" | "inelastic" | "unit elastic" | "perfectly inelastic";

export function isValidObservation(p1: number, q1: number, p2: number, q2: number): boolean {
  return [p1, q1, p2, q2].every((n) => Number.isFinite(n) && n > 0) && p1 !== p2;
}

export function arcElasticity(p1: number, q1: number, p2: number, q2: number): number {
  return ((q2 - q1) / ((q1 + q2) / 2)) / ((p2 - p1) / ((p1 + p2) / 2));
}

export function pointElasticity(p1: number, q1: number, p2: number, q2: number): number {
  return ((q2 - q1) / q1) / ((p2 - p1) / p1);
}

export function classify(e: number): ElasticityKind {
  const a = Math.abs(e);
  if (a < 1e-9) return "perfectly inelastic";
  if (Math.abs(a - 1) < 0.005) return "unit elastic";
  return a > 1 ? "elastic" : "inelastic";
}

export type ElasticityResult = {
  arc: number;
  point: number;
  kind: ElasticityKind;
  revenueBefore: number;
  revenueAfter: number;
  revenueChange: number;
  priceChange: number;
  quantityChange: number;
};

export function computeElasticity(p1: number, q1: number, p2: number, q2: number): ElasticityResult {
  const arc = arcElasticity(p1, q1, p2, q2);
  const r1 = p1 * q1;
  const r2 = p2 * q2;
  return {
    arc,
    point: pointElasticity(p1, q1, p2, q2),
    kind: classify(arc),
    revenueBefore: r1,
    revenueAfter: r2,
    revenueChange: r2 / r1 - 1,
    priceChange: p2 / p1 - 1,
    quantityChange: q2 / q1 - 1,
  };
}

export type Projection = {
  quantity: number;
  revenue: number;
  revenueChange: number;
  profit: number | null;
  profitChange: number | null;
};

/** What a new price does to volume, revenue and profit on a constant-elasticity curve. */
export function project(e: number, p1: number, q1: number, pNew: number, unitCost?: number): Projection {
  const quantity = q1 * Math.pow(pNew / p1, e);
  const revenue = pNew * quantity;
  const hasCost = unitCost !== undefined && Number.isFinite(unitCost);
  const profitBefore = hasCost ? (p1 - unitCost!) * q1 : null;
  const profit = hasCost ? (pNew - unitCost!) * quantity : null;
  return {
    quantity,
    revenue,
    revenueChange: revenue / (p1 * q1) - 1,
    profit,
    profitChange: profit !== null && profitBefore !== null && profitBefore !== 0 ? profit / profitBefore - 1 : null,
  };
}

/** The straight demand line through two observed points: quantity = intercept + slope x price. */
export type DemandLine = {
  slope: number;
  intercept: number;
  /** Price at which quantity reaches zero. null when the line does not slope down. */
  chokePrice: number | null;
};

export function demandLine(p1: number, q1: number, p2: number, q2: number): DemandLine {
  const slope = (q2 - q1) / (p2 - p1);
  const intercept = q1 - slope * p1;
  return { slope, intercept, chokePrice: slope < 0 ? -intercept / slope : null };
}

/** Quantity, revenue and profit at a price on the demand line. Quantity never goes below zero. */
export function projectOnLine(line: DemandLine, p1: number, q1: number, pNew: number, unitCost?: number): Projection {
  const quantity = Math.max(0, line.intercept + line.slope * pNew);
  const revenue = pNew * quantity;
  const hasCost = unitCost !== undefined && Number.isFinite(unitCost);
  const profitBefore = hasCost ? (p1 - unitCost!) * q1 : null;
  const profit = hasCost ? (pNew - unitCost!) * quantity : null;
  return {
    quantity,
    revenue,
    revenueChange: revenue / (p1 * q1) - 1,
    profit,
    profitChange: profit !== null && profitBefore !== null && profitBefore > 0 ? profit / profitBefore - 1 : null,
  };
}

/** Profit-maximising price on the demand line: halfway between unit cost and the choke price. */
export function profitMaxOnLine(line: DemandLine, unitCost: number): number | null {
  if (line.chokePrice === null || !(unitCost >= 0) || unitCost >= line.chokePrice) return null;
  return (line.chokePrice + unitCost) / 2;
}

/**
 * True when a price is further from the observed prices than the gap between them, where a line
 * fitted to two points is a rough guide at best.
 */
export function isExtrapolation(p1: number, p2: number, price: number): boolean {
  const lo = Math.min(p1, p2);
  const hi = Math.max(p1, p2);
  const gap = hi - lo;
  return price < lo - gap || price > hi + gap;
}

/** Profit-maximising price on a constant-elasticity curve. null when demand is not elastic. */
export function profitMaxPrice(e: number, unitCost: number): number | null {
  const a = Math.abs(e);
  if (!(a > 1) || !(unitCost > 0)) return null;
  return (unitCost * a) / (a - 1);
}
