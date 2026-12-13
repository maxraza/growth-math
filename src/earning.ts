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

const DAY_MS = 86_400_000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** ISO date → days since 1970-01-01 (UTC), or null if it isn't a real date. */
export function dayNumber(iso: string): number | null {
  const m = ISO.exec(iso.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return t / DAY_MS;
}

export function isoFromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

function yearOfDay(day: number): number {
  return new Date(day * DAY_MS).getUTCFullYear();
}

/** First day of a calendar year, as a day number. */
function yearStart(year: number): number {
  return Date.UTC(year, 0, 1) / DAY_MS;
}

/** Same month and day one year later; 29 Feb rolls back to 28 Feb. */
export function addOneYear(iso: string): string | null {
  const m = ISO.exec(iso.trim());
  if (!m || dayNumber(iso) === null) return null;
  const y = Number(m[1]) + 1;
  const mo = Number(m[2]);
  let d = Number(m[3]);
  if (mo === 2 && d === 29) d = 28;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Days of [a, b) that fall inside [c, d). */
function overlap(a: number, b: number, c: number, d: number): number {
  return Math.max(0, Math.min(b, d) - Math.max(a, c));
}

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
  totals: { written: number; earned: number };
};

export type EarningError = { error: string };

export function computeEarning(input: EarningInput): EarningResult | EarningError {
  const { premium } = input;
  if (!Number.isFinite(premium) || premium <= 0) return { error: "Written premium has to be a positive number." };

  const start = dayNumber(input.inception);
  if (start === null) return { error: "Inception has to be a real date (YYYY-MM-DD)." };
  const expiryIso = addOneYear(input.inception) as string;
  const expiry = dayNumber(expiryIso) as number;
  const termDays = expiry - start;

  let end = expiry;
  let cancelDay: number | null = null;
  const cancelIso = input.cancellation?.trim();
  if (cancelIso) {
    cancelDay = dayNumber(cancelIso);
    if (cancelDay === null) return { error: "Cancellation has to be a real date (YYYY-MM-DD), or blank." };
    if (cancelDay < start || cancelDay >= expiry) {
      return { error: `Cancellation has to fall inside cover: on or after ${isoFromDay(start)} and before ${expiryIso}.` };
    }
    end = cancelDay;
  }

  const returnPremium = cancelDay === null ? 0 : (premium * (expiry - cancelDay)) / termDays;

  const firstYear = yearOfDay(start);
  // Last year that sees any movement: the year of the last covered day, or of the cancellation.
  const lastYear = Math.max(yearOfDay(Math.max(start, end - 1)), cancelDay === null ? firstYear : yearOfDay(cancelDay));

  const years: EarningYear[] = [];
  let cumWritten = 0;
  let cumEarned = 0;
  for (let y = firstYear; y <= lastYear; y++) {
    const ys = yearStart(y);
    const ye = yearStart(y + 1);
    let written = 0;
    if (start >= ys && start < ye) written += premium;
    if (cancelDay !== null && cancelDay >= ys && cancelDay < ye) written -= returnPremium;
    const coveredDays = overlap(start, end, ys, ye);
    const earned = (premium * coveredDays) / termDays;
    cumWritten += written;
    cumEarned += earned;
    years.push({ year: y, written, earned, coveredDays, unearnedAtYearEnd: clean(cumWritten - cumEarned) });
  }

  return {
    inception: isoFromDay(start),
    expiry: expiryIso,
    coverEnd: isoFromDay(end),
    termDays,
    coveredDays: end - start,
    returnPremium,
    years,
    totals: { written: cumWritten, earned: cumEarned },
  };
}

/** Snap float noise (1e-13) to zero so "unearned 0" reads as 0. */
function clean(n: number): number {
  return Math.abs(n) < 1e-9 ? 0 : n;
}

export function isEarningError(r: EarningResult | EarningError): r is EarningError {
  return "error" in r;
}
