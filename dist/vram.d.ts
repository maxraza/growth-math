/**
 * VRAM estimate for running an LLM locally. Pure functions, no I/O.
 *
 *   weights  = parameters on the GPU x bits per weight / 8
 *   KV cache = 2 x layers x context tokens x KV width x bytes per value
 *   total    = weights + KV cache + fixed overhead
 *
 * KV width is the size of one layer's key (or value) vector per token: the hidden size for
 * plain attention, smaller with grouped-query attention (hidden x KV heads / heads).
 *
 * This is an estimate. Real builds mix precisions across tensors, engines reserve compute
 * buffers that grow with batch size, and vision or speech encoders add their own weights.
 * When a model file exists, its size on disk is the better figure for the weights, and the
 * calculator accepts it in place of the estimate.
 *
 * Sizes are reported in GiB (1024^3 bytes), which is what a "24 GB" card actually holds.
 */
export declare const GIB: number;
/** Approximate average bits per weight of common GGUF quantisation levels. */
export declare const QUANTS: readonly [{
    readonly id: "f16";
    readonly label: "F16 (full precision)";
    readonly bpw: 16;
}, {
    readonly id: "q8_0";
    readonly label: "Q8_0 (8-bit)";
    readonly bpw: 8.5;
}, {
    readonly id: "q6_k";
    readonly label: "Q6_K (6-bit)";
    readonly bpw: 6.59;
}, {
    readonly id: "q5_k_m";
    readonly label: "Q5_K_M (5-bit)";
    readonly bpw: 5.69;
}, {
    readonly id: "q4_k_m";
    readonly label: "Q4_K_M (4-bit)";
    readonly bpw: 4.85;
}, {
    readonly id: "iq4_xs";
    readonly label: "IQ4_XS (4-bit, small)";
    readonly bpw: 4.25;
}, {
    readonly id: "q3_k_m";
    readonly label: "Q3_K_M (3-bit)";
    readonly bpw: 3.91;
}, {
    readonly id: "iq3_xxs";
    readonly label: "IQ3_XXS (3-bit, small)";
    readonly bpw: 3.06;
}];
export declare const KV_PRECISIONS: readonly [{
    readonly id: "f16";
    readonly label: "F16 (default)";
    readonly bytes: 2;
}, {
    readonly id: "q8";
    readonly label: "Q8 (8-bit cache)";
    readonly bytes: 1;
}];
export declare const CARD_SIZES_GB: readonly [8, 12, 16, 24, 32, 48, 80];
/** Fixed allowance for compute buffers and the runtime, in GiB. */
export declare const OVERHEAD_GIB = 0.75;
export type VramInputs = {
    /** Parameters held on the GPU, in billions. */
    paramsB: number;
    bitsPerWeight: number;
    contextTokens: number;
    layers: number;
    /** Key/value width per layer per token. */
    kvWidth: number;
    kvBytes: number;
    /** Model file size in GB (10^9 bytes) to use in place of the weights estimate. */
    fileSizeGb?: number;
};
export type VramResult = {
    weightsGib: number;
    weightsFromFile: boolean;
    kvGib: number;
    overheadGib: number;
    totalGib: number;
    /** Smallest listed card the total fits on with the headroom below, or null. */
    smallestCardGb: number | null;
    fits: {
        cardGb: number;
        fits: boolean;
        freeGib: number;
    }[];
};
/** Share of a card kept free for the desktop and other processes. */
export declare const HEADROOM = 0.05;
export declare function isValidVramInputs(i: VramInputs): boolean;
export declare function weightsGib(paramsB: number, bitsPerWeight: number): number;
export declare function kvCacheGib(layers: number, contextTokens: number, kvWidth: number, kvBytes: number): number;
export declare function computeVram(i: VramInputs): VramResult;
/** Largest context that fits on a card with the other inputs fixed, rounded down to 1,024 tokens. */
export declare function maxContext(i: VramInputs, cardGb: number): number;
