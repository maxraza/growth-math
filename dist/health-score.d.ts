/**
 * Growth Health Score. Pure scoring logic plus the question bank.
 *
 * Model:
 *   - ten questions: 3 Pricing, 3 Acquisition, 2 Retention, 2 Data
 *   - each answer is 0 to 4
 *   - quadrant score = mean(answers) / 4  → 0..1
 *   - overall = round(100 × geometric mean of the four quadrant scores)
 *   - the weakest quadrant is the "fix first" call
 *
 * The equation is multiplicative, so one weak factor caps everything.
 * A zero anywhere gives an overall of zero. That is the point.
 */
export type Quadrant = "pricing" | "acquisition" | "retention" | "data";
export declare const QUADRANTS: Quadrant[];
export declare const QUADRANT_LABEL: Record<Quadrant, string>;
export type Question = {
    id: string;
    quadrant: Quadrant;
    prompt: string;
    /** Five anchors, index = score 0..4. */
    options: [string, string, string, string, string];
};
export declare const QUESTIONS: Question[];
export declare const FIX_FIRST: Record<Quadrant, string[]>;
export type QuadrantScores = Record<Quadrant, number>;
export type HealthResult = {
    quadrants: QuadrantScores;
    overall: number;
    weakest: Quadrant;
};
/** Geometric mean of the four quadrant scores (0..1) → 0..100, rounded. */
export declare function overallScore(q: QuadrantScores): number;
/** Lowest quadrant; ties resolve in QUADRANTS order. */
export declare function weakestQuadrant(q: QuadrantScores): Quadrant;
export declare function scoreFromQuadrants(q: QuadrantScores): HealthResult;
/**
 * answers: question id → 0..4. Missing answers count as 0.
 */
export declare function scoreAnswers(answers: Record<string, number>, questions?: Question[]): HealthResult;
