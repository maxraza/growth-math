/**
 * Insurance loss ratio, expense ratio and combined ratio. Pure functions, no I/O.
 *
 *   loss ratio     = incurred losses / earned premium
 *   LAE ratio      = loss adjustment expenses / earned premium
 *   expense ratio  = underwriting expenses / premium base
 *   combined ratio = loss ratio + LAE ratio + expense ratio
 *
 * The expense base is a convention, not a fact: the trade basis divides expenses by written
 * premium (expenses are mostly incurred when a policy is written), the statutory or financial
 * basis divides by earned premium. Both are supported; with no written premium the earned
 * basis is used.
 *
 * Rate indication, loss ratio method:
 *   permissible loss ratio = target combined ratio - expense ratio
 *   indicated rate change  = (loss ratio + LAE ratio) / permissible loss ratio - 1
 * This is the textbook form with no trend, development or credibility adjustment.
 */

export type LossRatioInputs = {
  earnedPremium: number;
  incurredLosses: number;
  lae?: number;
  expenses?: number;
  /** When given, the expense ratio uses it as the base (trade basis). */
  writtenPremium?: number;
  /** Target combined ratio as a fraction, for the rate indication. */
  targetCombined?: number;
};

export type LossRatioResult = {
  lossRatio: number;
  laeRatio: number;
  lossAndLaeRatio: number;
  expenseRatio: number;
  expenseBasis: "written" | "earned";
  combinedRatio: number;
  /** Earned premium minus losses, LAE and expenses. */
  underwritingResult: number;
  permissibleLossRatio: number | null;
  indicatedRateChange: number | null;
};

export function isValidLossInputs(i: LossRatioInputs): boolean {
  if (!(Number.isFinite(i.earnedPremium) && i.earnedPremium > 0)) return false;
  const nonNeg = [i.incurredLosses, i.lae ?? 0, i.expenses ?? 0];
  if (!nonNeg.every((n) => Number.isFinite(n) && n >= 0)) return false;
  if (i.writtenPremium !== undefined && !(Number.isFinite(i.writtenPremium) && i.writtenPremium > 0)) return false;
  return true;
}

export function computeLossRatio(i: LossRatioInputs): LossRatioResult {
  const lae = i.lae ?? 0;
  const expenses = i.expenses ?? 0;
  const lossRatio = i.incurredLosses / i.earnedPremium;
  const laeRatio = lae / i.earnedPremium;
  const expenseBasis = i.writtenPremium !== undefined ? "written" : "earned";
  const expenseRatio = expenses / (i.writtenPremium ?? i.earnedPremium);
  const lossAndLaeRatio = lossRatio + laeRatio;

  let permissible: number | null = null;
  let indicated: number | null = null;
  if (i.targetCombined !== undefined && Number.isFinite(i.targetCombined)) {
    const p = i.targetCombined - expenseRatio;
    if (p > 0) {
      permissible = p;
      indicated = lossAndLaeRatio / p - 1;
    }
  }

  return {
    lossRatio,
    laeRatio,
    lossAndLaeRatio,
    expenseRatio,
    expenseBasis,
    combinedRatio: lossAndLaeRatio + expenseRatio,
    underwritingResult: i.earnedPremium - i.incurredLosses - lae - expenses,
    permissibleLossRatio: permissible,
    indicatedRateChange: indicated,
  };
}
