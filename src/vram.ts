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

export const GIB = 1024 ** 3;

/** Approximate average bits per weight of common GGUF quantisation levels. */
export const QUANTS = [
  { id: "f16", label: "F16 (full precision)", bpw: 16 },
  { id: "q8_0", label: "Q8_0 (8-bit)", bpw: 8.5 },
  { id: "q6_k", label: "Q6_K (6-bit)", bpw: 6.59 },
  { id: "q5_k_m", label: "Q5_K_M (5-bit)", bpw: 5.69 },
  { id: "q4_k_m", label: "Q4_K_M (4-bit)", bpw: 4.85 },
  { id: "iq4_xs", label: "IQ4_XS (4-bit, small)", bpw: 4.25 },
  { id: "q3_k_m", label: "Q3_K_M (3-bit)", bpw: 3.91 },
  { id: "iq3_xxs", label: "IQ3_XXS (3-bit, small)", bpw: 3.06 },
] as const;

export const KV_PRECISIONS = [
  { id: "f16", label: "F16 (default)", bytes: 2 },
  { id: "q8", label: "Q8 (8-bit cache)", bytes: 1 },
] as const;

export const CARD_SIZES_GB = [8, 12, 16, 24, 32, 48, 80] as const;

/** Fixed allowance for compute buffers and the runtime, in GiB. */
export const OVERHEAD_GIB = 0.75;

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
  fits: { cardGb: number; fits: boolean; freeGib: number }[];
};

/** Share of a card kept free for the desktop and other processes. */
export const HEADROOM = 0.05;

export function isValidVramInputs(i: VramInputs): boolean {
  const pos = [i.paramsB, i.bitsPerWeight, i.contextTokens, i.layers, i.kvWidth, i.kvBytes];
  if (!pos.every((n) => Number.isFinite(n) && n > 0)) return false;
  if (i.fileSizeGb !== undefined && !(Number.isFinite(i.fileSizeGb) && i.fileSizeGb > 0)) return false;
  return true;
}

export function weightsGib(paramsB: number, bitsPerWeight: number): number {
  return (paramsB * 1e9 * bitsPerWeight) / 8 / GIB;
}

export function kvCacheGib(layers: number, contextTokens: number, kvWidth: number, kvBytes: number): number {
  return (2 * layers * contextTokens * kvWidth * kvBytes) / GIB;
}

export function computeVram(i: VramInputs): VramResult {
  const fromFile = i.fileSizeGb !== undefined;
  const w = fromFile ? (i.fileSizeGb! * 1e9) / GIB : weightsGib(i.paramsB, i.bitsPerWeight);
  const kv = kvCacheGib(i.layers, i.contextTokens, i.kvWidth, i.kvBytes);
  const total = w + kv + OVERHEAD_GIB;
  const fits = CARD_SIZES_GB.map((cardGb) => {
    const usable = cardGb * (1 - HEADROOM);
    return { cardGb, fits: total <= usable, freeGib: cardGb - total };
  });
  return {
    weightsGib: w,
    weightsFromFile: fromFile,
    kvGib: kv,
    overheadGib: OVERHEAD_GIB,
    totalGib: total,
    smallestCardGb: fits.find((f) => f.fits)?.cardGb ?? null,
    fits,
  };
}

/** Largest context that fits on a card with the other inputs fixed, rounded down to 1,024 tokens. */
export function maxContext(i: VramInputs, cardGb: number): number {
  const fromFile = i.fileSizeGb !== undefined;
  const w = fromFile ? (i.fileSizeGb! * 1e9) / GIB : weightsGib(i.paramsB, i.bitsPerWeight);
  const room = cardGb * (1 - HEADROOM) - w - OVERHEAD_GIB;
  if (room <= 0) return 0;
  const perToken = (2 * i.layers * i.kvWidth * i.kvBytes) / GIB;
  return Math.floor(room / perToken / 1024) * 1024;
}
