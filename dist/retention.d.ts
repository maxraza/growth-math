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
export declare const DELTA_BPS = 0.01;
export declare const MIN_CHURN = 0.001;
export declare function isValidChurn(c: number): boolean;
export declare function survival(c: number, months: number): number;
export declare function halfLife(c: number): number;
export declare function expectedLifetime(c: number): number;
export declare function ltvProxy(c: number, arpu: number, grossMargin?: number): number;
export declare function improvedChurn(c: number, delta?: number): number;
/** Survival at months 0..n inclusive. */
export declare function survivalCurve(c: number, months?: number): number[];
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
    gain: {
        halfLife: number;
        lifetime: number;
        ltv: number | null;
        retainedAt12: number;
    };
};
/**
 * Everything the calculator shows. Returns null for invalid churn
 * (≤0 or ≥1) so the UI can show a validation message instead of numbers.
 */
export declare function computeRetention(c: number, opts?: {
    arpu?: number;
    grossMargin?: number;
}): RetentionResult | null;
