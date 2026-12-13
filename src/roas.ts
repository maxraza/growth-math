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

export function contribution(i: RoasInputs): number {
  return i.price - i.cogs - (i.fulfilment ?? 0) - i.price * ((i.feeRate ?? 0) + (i.otherRate ?? 0));
}

export function isValidRoasInputs(i: RoasInputs): boolean {
  const nums = [i.price, i.cogs, i.fulfilment ?? 0, i.feeRate ?? 0, i.otherRate ?? 0];
  if (!nums.every((n) => Number.isFinite(n) && n >= 0)) return false;
  if (!(i.price > 0)) return false;
  const n = i.ordersPerCustomer ?? 1;
  if (!(Number.isFinite(n) && n >= 1)) return false;
  return contribution(i) > 0;
}

export function computeRoas(i: RoasInputs): RoasResult {
  const c = contribution(i);
  const n = i.ordersPerCustomer ?? 1;
  const margin = c / i.price;
  const lifetimeMargin = margin * n;
  const target = i.targetProfit ?? 0;
  // The target is a share of all revenue from the customer, so it comes off the margin on every order.
  const reachable = target > 0 && margin - target > 0;
  return {
    contribution: c,
    margin,
    breakEvenRoas: 1 / lifetimeMargin,
    breakEvenCpa: c * n,
    targetRoas: reachable ? 1 / (n * (margin - target)) : null,
    targetCpa: reachable ? i.price * n * (margin - target) : null,
  };
}

/** A campaign's actual position against break-even. */
export function campaignPosition(spend: number, revenue: number, margin: number) {
  const roas = revenue / spend;
  const profit = revenue * margin - spend;
  return { roas, profit, aboveBreakEven: profit >= 0 };
}
