export type GlobalFuturesCandle = {
  time: string;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const SESSION_OFFSET = 8 * HOUR;

export const GLOBAL_FUTURES_CHART_RESOLUTIONS: Record<
  string,
  { resolution: string; duration: number }
> = {
  "1M": { resolution: "1", duration: MINUTE },
  "5M": { resolution: "5", duration: 5 * MINUTE },
  "15M": { resolution: "15", duration: 15 * MINUTE },
  "30M": { resolution: "30", duration: 30 * MINUTE },
  "1H": { resolution: "60", duration: HOUR },
  "2H": { resolution: "120", duration: 2 * HOUR },
  "4H": { resolution: "120", duration: 4 * HOUR },
  "6H": { resolution: "360", duration: 6 * HOUR },
  "1D": { resolution: "1D", duration: DAY },
  "1W": { resolution: "1D", duration: 7 * DAY },
  "1MO": { resolution: "1D", duration: 31 * DAY },
};

export function isAggregatedGlobalFuturesTimeframe(
  timeframe: string
): boolean {
  return (
    timeframe === "4H" ||
    timeframe === "1W" ||
    timeframe === "1MO"
  );
}

export function getGlobalFuturesBucketStart(
  timestamp: number,
  timeframe: string
): number {
  if (timeframe === "4H") {
    return Math.floor(timestamp / (4 * HOUR)) * 4 * HOUR;
  }

  if (!isAggregatedGlobalFuturesTimeframe(timeframe)) {
    return timestamp;
  }

  const date = new Date(timestamp - SESSION_OFFSET);

  if (timeframe === "1W") {
    const weekday = (date.getUTCDay() + 6) % 7;

    return Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() - weekday
    ) + SESSION_OFFSET;
  }

  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    1
  ) + SESSION_OFFSET;
}

export function normalizeGlobalFuturesLiveCandle(
  value: unknown
): GlobalFuturesCandle | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const data = value as Record<string, unknown>;

  const fields = [
    data.tick,
    data.open,
    data.high,
    data.low,
    data.close,
    data.volume,
  ];

  if (
    !fields.every(
      (item) =>
        typeof item === "number" &&
        Number.isFinite(item)
    )
  ) {
    return null;
  }

  const [tick, open, high, low, close, volume] =
    fields as number[];

  if (
    !Number.isSafeInteger(tick) ||
    tick <= 0 ||
    tick > Date.now() + 5000 ||
    open <= 0 ||
    high <= 0 ||
    low <= 0 ||
    close <= 0 ||
    high < Math.max(open, close) ||
    low > Math.min(open, close) ||
    volume < 0
  ) {
    return null;
  }

  return {
    time: String(tick),
    price: close,
    open,
    high,
    low,
    close,
    volume,
  };
}

export function upsertGlobalFuturesCandle(
  candles: GlobalFuturesCandle[],
  incoming: GlobalFuturesCandle
): GlobalFuturesCandle[] {
  const unique = new Map(
    candles.map((candle) => [
      Number(candle.time),
      candle,
    ])
  );

  // The incoming candle is cumulative.
  // Replace the previous value for this timestamp.
  unique.set(Number(incoming.time), incoming);

  return Array.from(unique.values()).sort(
    (a, b) => Number(a.time) - Number(b.time)
  );
}

export function aggregateGlobalFuturesCandles(
  candles: GlobalFuturesCandle[],
  timeframe: string
): GlobalFuturesCandle[] {
  const unique = new Map<number, GlobalFuturesCandle>();

  for (const candle of candles) {
    unique.set(Number(candle.time), candle);
  }

  const sorted = Array.from(unique.values()).sort(
    (a, b) => Number(a.time) - Number(b.time)
  );

  if (!isAggregatedGlobalFuturesTimeframe(timeframe)) {
    return sorted;
  }

  const buckets = new Map<number, GlobalFuturesCandle>();

  for (const candle of sorted) {
    const start = getGlobalFuturesBucketStart(
      Number(candle.time),
      timeframe
    );

    const existing = buckets.get(start);

    if (!existing) {
      buckets.set(start, {
        ...candle,
        time: String(start),
      });

      continue;
    }

    buckets.set(start, {
      ...existing,
      high: Math.max(existing.high, candle.high),
      low: Math.min(existing.low, candle.low),
      close: candle.close,
      price: candle.close,
      volume: existing.volume + candle.volume,
    });
  }

  return Array.from(buckets.values());
}

export function getGlobalFuturesSourceTail(
  sourceCandles: GlobalFuturesCandle[],
  displayCandles: GlobalFuturesCandle[],
  timeframe: string
): GlobalFuturesCandle[] {
  if (!isAggregatedGlobalFuturesTimeframe(timeframe)) {
    return sourceCandles.slice(-2);
  }

  const earliestBucket =
    displayCandles.at(-2) ?? displayCandles[0];

  if (!earliestBucket) return [];

  const start = Number(earliestBucket.time);

  return sourceCandles.filter(
    (candle) =>
      getGlobalFuturesBucketStart(
        Number(candle.time),
        timeframe
      ) >= start
  );
}
