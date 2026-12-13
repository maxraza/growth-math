/**
 * Premium earning for one annual policy. Pure functions, no I/O.
 *
 * Model (matches the Insurance Semantic Layer's `earned` measure kind):
 *   - cover is the half-open interval [inception, expiry), expiry = inception + 1 year
 *     (a 29 Feb inception expires on 28 Feb the following year)
 *   - premium earns daily pro rata: premium × covered days / term days
 *   - the full premium is written on the inception date
 *   - an optional cancellation date ends cover early; the unexpired share,
 *     premium × (expiry − cancellation) / term days, is written back (negative)
 *     on the cancellation date: a pro-rata return
 *   - unearned at a year end = cumulative written − cumulative earned
 *
 * Dates are ISO "YYYY-MM-DD" strings, handled as UTC day numbers so time zones
 * and daylight saving never move a boundary.
 */
/** ISO date → days since 1970-01-01 (UTC), or null if it isn't a real date. */
export declare function dayNumber(iso: string): number | null;
export declare function isoFromDay(day: number): string;
/** Same month and day one year later; 29 Feb rolls back to 28 Feb. */
export declare function addOneYear(iso: string): string | null;
export type EarningInput = {
    premium: number;
    inception: string;
    /** Optional. Must be on or after inception and before expiry. */
    cancellation?: string | null;
};
export type EarningYear = {
    year: number;
    written: number;
    earned: number;
    /** Unearned premium reserve at 31 Dec of this year. */
    unearnedAtYearEnd: number;
    coveredDays: number;
};
export type EarningResult = {
    inception: string;
    expiry: string;
    /** Exclusive end of cover: the cancellation date if cancelled, else expiry. */
    coverEnd: string;
    termDays: number;
    coveredDays: number;
    returnPremium: number;
    years: EarningYear[];
    totals: {
        written: number;
        earned: number;
    };
};
export type EarningError = {
    error: string;
};
export declare function computeEarning(input: EarningInput): EarningResult | EarningError;
export declare function isEarningError(r: EarningResult | EarningError): r is EarningError;
