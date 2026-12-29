export const GABY_FREE_ALLOWANCE = 30_000_000;
export const GABY_COST_MODEL = "gpt-5.6-luna";

// Integer nano-dollars per token.
// One USD equals 1,000,000,000 nano-dollars.
const INPUT_COST = 200;
const CACHED_INPUT_COST = 20;
const CACHE_WRITE_COST = 250;
const OUTPUT_COST = 1200;

export type GabyTokenUsage = {
  model: string;
  inputTokens: number;
  cachedTokens?: number;
  cacheWriteTokens?: number;
  outputTokens: number;
};

function validateTokens(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("Invalid Gaby token usage.");
  }

  return value;
}

export function calculateGabyUsageCost(
  usage: GabyTokenUsage
): number {
  if (usage.model !== GABY_COST_MODEL) {
    throw new Error("Unsupported Gaby billing model.");
  }

  const input = validateTokens(usage.inputTokens);
  const output = validateTokens(usage.outputTokens);
  const cached = validateTokens(usage.cachedTokens ?? 0);

  if (cached > input) {
    throw new Error("Invalid cached token count.");
  }

  const written = validateTokens(
    usage.cacheWriteTokens ?? input - cached
  );

  if (cached + written > input) {
    throw new Error("Invalid input token breakdown.");
  }

  const uncached = input - cached - written;

  const cost =
    uncached * INPUT_COST +
    cached * CACHED_INPUT_COST +
    written * CACHE_WRITE_COST +
    output * OUTPUT_COST;

  if (!Number.isSafeInteger(cost)) {
    throw new Error("Invalid Gaby usage cost.");
  }

  return cost;
}

export function gabyCostToUsd(cost: number): number {
  return cost / 1_000_000_000;
}