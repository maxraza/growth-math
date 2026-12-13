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
export declare function isValidLossInputs(i: LossRatioInputs): boolean;
export declare function computeLossRatio(i: LossRatioInputs): LossRatioResult;
