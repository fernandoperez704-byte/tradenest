import type { PricePoint } from "@/app/simulator/types/simulator";

export type DetectedTrendline = {
  direction: "BULLISH" | "BEARISH";
  upper: {
    startTime: number;
    startPrice: number;
    endTime: number;
    endPrice: number;
  };
  lower: {
    startTime: number;
    startPrice: number;
    endTime: number;
    endPrice: number;
  };
};

function detectTrendline(
  history: PricePoint[],
  structure?: string
): DetectedTrendline | null {
  if (
    history.length < 25 ||
    !["BULLISH", "BEARISH"].includes(structure || "")
  ) {
    return null;
  }

  const bullish = structure === "BULLISH";

  // Focus only on the current active move.
  const recent = history.slice(-40);
  const latestIndex = recent.length - 1;

  if (latestIndex < 12) return null;

  // Don't allow the current few candles to become the start.
  const startSearch = recent.slice(0, -6);

  let startIndex = 0;

  for (let i = 1; i < startSearch.length; i++) {
    const better = bullish
      ? startSearch[i].low < startSearch[startIndex].low
      : startSearch[i].high > startSearch[startIndex].high;

    if (better) startIndex = i;
  }

  // Find meaningful swings only AFTER the active move started.
  const swings = recent
    .map((candle, index) => ({ candle, index }))
    .filter(({ candle, index }) => {
      if (
        index <= startIndex + 3 ||
        index < 2 ||
        index >= recent.length - 2
      ) {
        return false;
      }

      return bullish
        ? candle.low < recent[index - 1].low &&
            candle.low < recent[index - 2].low &&
            candle.low < recent[index + 1].low &&
            candle.low < recent[index + 2].low
        : candle.high > recent[index - 1].high &&
            candle.high > recent[index - 2].high &&
            candle.high > recent[index + 1].high &&
            candle.high > recent[index + 2].high;
    });

  const startPrice = bullish
    ? recent[startIndex].low
    : recent[startIndex].high;

  if (!Number.isFinite(startPrice) || startPrice <= 0) {
    return null;
  }

  // Allow minor wick noise relative to the typical candle range,
  // but do not allow the trendline to cross candle bodies.
  const ranges = recent
    .map(candle => candle.high - candle.low)
    .filter(range => Number.isFinite(range) && range > 0)
    .sort((a, b) => a - b);

  if (!ranges.length) return null;

  const epsilon =
    Number.EPSILON * Math.max(1, Math.abs(startPrice)) * 32;

  const wickTolerance = Math.max(
    epsilon,
    ranges[Math.floor(ranges.length / 2)] * 0.1
  );

  function respectsBoundary(
    slope: number,
    throughIndex: number
  ) {
    for (let i = startIndex; i <= throughIndex; i++) {
      const candle = recent[i];

      const projected =
        startPrice + slope * (i - startIndex);

      const wick = bullish ? candle.low : candle.high;

      const body = bullish
        ? Math.min(candle.open, candle.close)
        : Math.max(candle.open, candle.close);

      if (
        !Number.isFinite(projected) ||
        !Number.isFinite(wick) ||
        !Number.isFinite(body)
      ) {
        return false;
      }

      const wickViolation = bullish
        ? projected - wick
        : wick - projected;

      const bodyViolation = bullish
        ? projected - body
        : body - projected;

      if (
        wickViolation > wickTolerance ||
        bodyViolation > epsilon
      ) {
        return false;
      }
    }

    return true;
  }

  let bestAnchor: (typeof swings)[number] | null = null;
  let bestSlope = 0;
  let bestTouchCount = 0;

  for (const candidate of swings) {
    if (candidate.index - startIndex < 6) continue;

    const candidatePrice = bullish
      ? candidate.candle.low
      : candidate.candle.high;

    const candidateSlope =
      (candidatePrice - startPrice) /
      (candidate.index - startIndex);

    if (
      !Number.isFinite(candidateSlope) ||
      (bullish ? candidateSlope <= 0 : candidateSlope >= 0)
    ) {
      continue;
    }

    if (
      !respectsBoundary(candidateSlope, candidate.index)
    ) {
      continue;
    }

    // Count confirmed swing points aligned with the candidate.
    let touchCount = 1;

    for (const swing of swings) {
      if (swing.index > candidate.index) break;

      const projected =
        startPrice +
        candidateSlope * (swing.index - startIndex);

      const swingPrice = bullish
        ? swing.candle.low
        : swing.candle.high;

      if (
        Math.abs(swingPrice - projected) <= wickTolerance
      ) {
        touchCount++;
      }
    }

    if (
      touchCount > bestTouchCount ||
      (
        touchCount === bestTouchCount &&
        candidate.index > (bestAnchor?.index ?? -1)
      )
    ) {
      bestAnchor = candidate;
      bestSlope = candidateSlope;
      bestTouchCount = touchCount;
    }
  }

  if (!bestAnchor) return null;

  // Validate the established structure against subsequent
  // candles rather than refitting an invalidated channel.
  if (!respectsBoundary(bestSlope, latestIndex)) {
    return null;
  }

  const slope = bestSlope;

  const projectedEnd =
    startPrice +
    slope * (latestIndex - startIndex);

  // Measure the opposite side only inside THIS active move.
  const offsets: number[] = [];

  for (let i = startIndex; i <= latestIndex; i++) {
    const projected =
      startPrice +
      slope * (i - startIndex);

    const offset = bullish
      ? recent[i].high - projected
      : projected - recent[i].low;

    if (offset > 0) offsets.push(offset);
  }

  if (!offsets.length) return null;

  offsets.sort((a, b) => a - b);

  // Ignore one crazy wick, but contain most of the move.
  const offsetIndex = Math.floor(
    (offsets.length - 1) * 0.9
  );

  const channelOffset = offsets[offsetIndex];

  const startTime = Number(recent[startIndex].time);
  const endTime = Number(recent[latestIndex].time);

  if (bullish) {
    return {
      direction: "BULLISH",

      lower: {
        startTime,
        startPrice,
        endTime,
        endPrice: projectedEnd,
      },

      upper: {
        startTime,
        startPrice: startPrice + channelOffset,
        endTime,
        endPrice: projectedEnd + channelOffset,
      },
    };
  }

  return {
    direction: "BEARISH",

    upper: {
      startTime,
      startPrice,
      endTime,
      endPrice: projectedEnd,
    },

    lower: {
      startTime,
      startPrice: startPrice - channelOffset,
      endTime,
      endPrice: projectedEnd - channelOffset,
    },
  };
}

export function detectMarketTrendline(
  history: PricePoint[],
  structure?: string
): DetectedTrendline | null {
  if (!Array.isArray(history) || history.length < 20) {
    return null;
  }

  try {
    return detectTrendline(history, structure);
  } catch {
    return null;
  }
}
