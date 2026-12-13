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
export declare function isValidObservation(p1: number, q1: number, p2: number, q2: number): boolean;
export declare function arcElasticity(p1: number, q1: number, p2: number, q2: number): number;
export declare function pointElasticity(p1: number, q1: number, p2: number, q2: number): number;
export declare function classify(e: number): ElasticityKind;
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
export declare function computeElasticity(p1: number, q1: number, p2: number, q2: number): ElasticityResult;
export type Projection = {
    quantity: number;
    revenue: number;
    revenueChange: number;
    profit: number | null;
    profitChange: number | null;
};
/** What a new price does to volume, revenue and profit on a constant-elasticity curve. */
export declare function project(e: number, p1: number, q1: number, pNew: number, unitCost?: number): Projection;
/** The straight demand line through two observed points: quantity = intercept + slope x price. */
export type DemandLine = {
    slope: number;
    intercept: number;
    /** Price at which quantity reaches zero. null when the line does not slope down. */
    chokePrice: number | null;
};
export declare function demandLine(p1: number, q1: number, p2: number, q2: number): DemandLine;
/** Quantity, revenue and profit at a price on the demand line. Quantity never goes below zero. */
export declare function projectOnLine(line: DemandLine, p1: number, q1: number, pNew: number, unitCost?: number): Projection;
/** Profit-maximising price on the demand line: halfway between unit cost and the choke price. */
export declare function profitMaxOnLine(line: DemandLine, unitCost: number): number | null;
/**
 * True when a price is further from the observed prices than the gap between them, where a line
 * fitted to two points is a rough guide at best.
 */
export declare function isExtrapolation(p1: number, p2: number, price: number): boolean;
/** Profit-maximising price on a constant-elasticity curve. null when demand is not elastic. */
export declare function profitMaxPrice(e: number, unitCost: number): number | null;
