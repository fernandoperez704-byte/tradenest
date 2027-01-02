export type VolatilityCandle = {
  high: number;
  low: number;
  close: number;
};

export type VolatilityAnalysis = {
  atrPeriod: number;
  atr: number;
  atrPercent: number;

  baselineAtrPercent: number | null;
  baselineSampleCount: number;
  relativeVolatility: number | null;

  regime: "LOW" | "NORMAL" | "HIGH" | null;
  direction: "EXPANDING" | "STABLE" | "CONTRACTING" | null;
};

const ATR_PERIOD = 14;
const BASELINE_PERIOD = 50;
const MIN_BASELINE_SAMPLES = 20;
const DIRECTION_PERIOD = 5;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Calculates volatility from chronological, completed candles.
 * All measurements belong to the supplied candle timeframe.
 */
export function getVolatilityAnalysis(
  candles: readonly VolatilityCandle[]
): VolatilityAnalysis | null {
  if (candles.length < ATR_PERIOD + 1) {
    return null;
  }

  const valid = candles.every(candle =>
    [candle.high, candle.low, candle.close].every(
      value => Number.isFinite(value) && value > 0
    ) &&
    candle.high >= candle.low &&
    candle.close >= candle.low &&
    candle.close <= candle.high
  );

  if (!valid) return null;

  const atrPercentHistory: number[] = [];

  let initialRangeTotal = 0;
  let atr = 0;

  for (let i = 1; i < candles.length; i++) {
    const candle = candles[i];
    const previous = candles[i - 1];

    const trueRange = Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - previous.close),
      Math.abs(candle.low - previous.close)
    );

    if (i <= ATR_PERIOD) {
      initialRangeTotal += trueRange;

      if (i < ATR_PERIOD) continue;

      atr = initialRangeTotal / ATR_PERIOD;
    } else {
      atr = (
        atr * (ATR_PERIOD - 1) + trueRange
      ) / ATR_PERIOD;
    }

    atrPercentHistory.push(
      (atr / candle.close) * 100
    );
  }

  const atrPercent =
    atrPercentHistory[atrPercentHistory.length - 1];

  const previousValues = atrPercentHistory.slice(0, -1);

  const baselineValues =
    previousValues.slice(-BASELINE_PERIOD);

  const baselineAtrPercent =
    baselineValues.length >= MIN_BASELINE_SAMPLES
      ? median(baselineValues)
      : null;

  const relativeVolatility =
    baselineAtrPercent !== null && baselineAtrPercent > 0
      ? atrPercent / baselineAtrPercent
      : null;

  let regime: VolatilityAnalysis["regime"] = null;

  if (baselineAtrPercent !== null) {
    if (baselineAtrPercent === 0) {
      regime = atrPercent === 0 ? "NORMAL" : "HIGH";
    } else if (atrPercent < baselineAtrPercent * 0.75) {
      regime = "LOW";
    } else if (atrPercent > baselineAtrPercent * 1.25) {
      regime = "HIGH";
    } else {
      regime = "NORMAL";
    }
  }

  let direction: VolatilityAnalysis["direction"] = null;

  if (previousValues.length >= DIRECTION_PERIOD) {
    const recentReference = median(
      previousValues.slice(-DIRECTION_PERIOD)
    );

    if (atrPercent > recentReference * 1.10) {
      direction = "EXPANDING";
    } else if (atrPercent < recentReference * 0.90) {
      direction = "CONTRACTING";
    } else {
      direction = "STABLE";
    }
  }

  return {
    atrPeriod: ATR_PERIOD,
    atr,
    atrPercent,
    baselineAtrPercent,
    baselineSampleCount: baselineValues.length,
    relativeVolatility,
    regime,
    direction,
  };
}

/**
 * Shared adapter for existing chronological chart histories.
 * Conservatively excludes the latest potentially forming candle.
 */
export function getChartVolatilityAnalysis(history: unknown) {
  if (!Array.isArray(history)) return null;

  const completed = history.slice(-200, -1);

  if (completed.length < ATR_PERIOD + 1) return null;

  let previousTime = 0;

  for (const candle of completed) {
    if (!candle || typeof candle !== "object") return null;

    const rawTime = candle.time;

    const numericTime =
      typeof rawTime === "number" ||
      typeof rawTime === "string"
        ? Number(rawTime)
        : NaN;

    const timeMs = Number.isFinite(numericTime)
      ? numericTime < 100000000000
        ? numericTime * 1000
        : numericTime
      : typeof rawTime === "string"
        ? Date.parse(rawTime)
        : NaN;

    if (
      !Number.isFinite(timeMs) ||
      timeMs <= previousTime
    ) {
      return null;
    }

    previousTime = timeMs;
  }

  const analysis = getVolatilityAnalysis(completed);

  if (!analysis) return null;

  const latest = history[history.length - 1];
  const previousClose = completed[completed.length - 1].close;

  let latestCandleVolatility = null;

  if (
    latest &&
    typeof latest === "object" &&
    [latest.high, latest.low, latest.close].every(
      value => typeof value === "number" &&
        Number.isFinite(value) && value > 0
    ) &&
    latest.high >= latest.low &&
    latest.close >= latest.low &&
    latest.close <= latest.high
  ) {
    const rawTime = latest.time;

    const numericTime =
      typeof rawTime === "number" ||
      typeof rawTime === "string"
        ? Number(rawTime)
        : NaN;

    const timeMs = Number.isFinite(numericTime)
      ? numericTime < 100000000000
        ? numericTime * 1000
        : numericTime
      : typeof rawTime === "string"
        ? Date.parse(rawTime)
        : NaN;

    if (Number.isFinite(timeMs) && timeMs > previousTime) {
      const trueRange = Math.max(
        latest.high - latest.low,
        Math.abs(latest.high - previousClose),
        Math.abs(latest.low - previousClose)
      );

      latestCandleVolatility = {
        timeMs,
        trueRange,
        trueRangePercent: trueRange / previousClose * 100,
        relativeToAtr:
          analysis.atr > 0
            ? trueRange / analysis.atr
            : null,
        mayBeIncomplete: true,
      };
    }
  }

  return {
    ...analysis,
    completedCandleCount: completed.length,
    lastCompletedCandleTimeMs: previousTime,
    latestCandleExcluded: true,
    latestCandleVolatility,
  };
}
