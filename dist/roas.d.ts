/**
 * Break-even ROAS maths. Pure functions, no I/O.
 *
 * Model, per order:
 *   contribution = price - cost of goods - fulfilment - price x (fee rate + other variable rate)
 *   margin       = contribution / price
 *   break-even ROAS = 1 / margin          (ad spend that the first order exactly pays back)
 *   break-even CPA  = contribution        (the most one order can cost to acquire)
 *
 * Repeat purchases stretch both: with n orders per customer over the window that matters,
 * break-even ROAS on the first order is 1 / (margin x n) and break-even CPA is contribution x n.
 * A target profit, as a share of revenue kept after ads, raises the bar to 1 / (n x (margin - target)).
 *
 * Rates are fractions (0.03 = 3%), money is in any one currency.
 */
export type RoasInputs = {
    price: number;
    cogs: number;
    fulfilment?: number;
    /** Payment and marketplace fees as a share of price. */
    feeRate?: number;
    /** Any other cost that scales with revenue (returns allowance, commissions). */
    otherRate?: number;
    /** Orders per customer over the payback window. 1 means first order only. */
    ordersPerCustomer?: number;
    /** Profit to keep after ads, as a share of revenue. */
    targetProfit?: number;
};
export type RoasResult = {
    contribution: number;
    margin: number;
    breakEvenRoas: number;
    breakEvenCpa: number;
    /** ROAS needed to keep the target profit. null when the target is not reachable at this margin. */
    targetRoas: number | null;
    targetCpa: number | null;
};
export declare function contribution(i: RoasInputs): number;
export declare function isValidRoasInputs(i: RoasInputs): boolean;
export declare function computeRoas(i: RoasInputs): RoasResult;
/** A campaign's actual position against break-even. */
export declare function campaignPosition(spend: number, revenue: number, margin: number): {
    roas: number;
    profit: number;
    aboveBreakEven: boolean;
};
