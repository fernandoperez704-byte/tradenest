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

  // Use available history, not a predetermined candle window.
  const recent = history;
  const latestIndex = recent.length - 1;

  // Identify confirmed structural swings.
  const swings = recent
    .map((candle, index) => ({ candle, index }))
    .filter(({ candle, index }) => {
      if (index < 2 || index >= recent.length - 2) {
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

  const priceOf = (swing: (typeof swings)[number]) =>
    bullish ? swing.candle.low : swing.candle.high;

  type ActiveTrendline = {
    startIndex: number;
    anchorIndex: number;
    startPrice: number;
    slope: number;
    epsilon: number;
    wickTolerance: number;
    checkedThrough: number;
  };

  function firstViolation(
    line: ActiveTrendline,
    from: number,
    through: number
  ): number | null {
    for (let i = from; i <= through; i++) {
      const candle = recent[i];

      const projected =
        line.startPrice +
        line.slope * (i - line.startIndex);

      const wick = bullish ? candle.low : candle.high;

      const body = bullish
        ? Math.min(candle.open, candle.close)
        : Math.max(candle.open, candle.close);

      if (
        !Number.isFinite(projected) ||
        !Number.isFinite(wick) ||
        !Number.isFinite(body)
      ) {
        return i;
      }

      const wickViolation = bullish
        ? projected - wick
        : wick - projected;

      const bodyViolation = bullish
        ? projected - body
        : body - projected;

      if (
        wickViolation > line.wickTolerance ||
        bodyViolation > line.epsilon
      ) {
        return i;
      }
    }

    return null;
  }

  let active: ActiveTrendline | null = null;
  let segmentStart = 0;

  // Process structural events in chronological order.
  for (let position = 0; position < swings.length; position++) {
    const anchor = swings[position];
    const through = anchor.index + 2;

    if (active) {
      const violation = firstViolation(
        active,
        active.checkedThrough + 1,
        through
      );

      if (violation !== null) {
        active = null;
        segmentStart = violation;
      } else {
        active.checkedThrough = through;
      }
    }

    const previous = swings[position - 1];

    // Without an active line, opposing structural swings
    // establish a new potential movement.
    if (
      !active &&
      previous &&
      previous.index >= segmentStart &&
      (
        bullish
          ? priceOf(anchor) <= priceOf(previous)
          : priceOf(anchor) >= priceOf(previous)
      )
    ) {
      segmentStart = anchor.index;
    }

    const earliest = active
      ? Math.max(segmentStart, active.anchorIndex)
      : segmentStart;

    // Prefer the newest structurally valid starting point.
    for (let j = position - 1; j >= 0; j--) {
      const start = swings[j];

      if (start.index < earliest) break;

      const span = anchor.index - start.index;

      if (span < 6) continue;

      const startPrice = priceOf(start);

      const slope =
        (priceOf(anchor) - startPrice) / span;

      if (
        !Number.isFinite(startPrice) ||
        startPrice <= 0 ||
        !Number.isFinite(slope) ||
        (bullish ? slope <= 0 : slope >= 0)
      ) {
        continue;
      }

      // An existing valid line should not be replaced
      // merely by a flatter candidate.
      if (
        active &&
        Math.abs(slope) <= Math.abs(active.slope)
      ) {
        continue;
      }

      // Calculate tolerance from the candidate move itself.
      const ranges = recent
        .slice(start.index, anchor.index + 1)
        .map(candle => candle.high - candle.low)
        .filter(range => Number.isFinite(range) && range > 0)
        .sort((a, b) => a - b);

      if (!ranges.length) continue;

      const epsilon =
        Number.EPSILON *
        Math.max(1, Math.abs(startPrice)) *
        32;

      const wickTolerance = Math.max(
        epsilon,
        ranges[Math.floor(ranges.length / 2)] * 0.1
      );

      // Require meaningful acceleration beyond normal
      // wick noise before replacing an active trendline.
      if (
        active &&
        (
          Math.abs(slope) - Math.abs(active.slope)
        ) * span <= wickTolerance
      ) {
        continue;
      }

      const candidate: ActiveTrendline = {
        startIndex: start.index,
        anchorIndex: anchor.index,
        startPrice,
        slope,
        epsilon,
        wickTolerance,
        checkedThrough: through,
      };

      if (
        firstViolation(
          candidate,
          start.index,
          through
        ) !== null
      ) {
        continue;
      }

      active = candidate;
      break;
    }
  }

  if (
    !active ||
    firstViolation(
      active,
      active.checkedThrough + 1,
      latestIndex
    ) !== null
  ) {
    return null;
  }

  const { startIndex, startPrice, slope } = active;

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
