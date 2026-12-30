import {
  getMarketIntelligence,
  type Candle,
} from "@/lib/gabyMarketIntelligence";

const DAY_MS = 86_400_000;
const MIN_HISTORY = 100;

export function analyzeSpotDailyMarket(
  symbol: string,
  candles: Candle[],
  now = Date.now()
) {
  const dayStart =
    Math.floor(now / DAY_MS) * DAY_MS;

  const expectedLatest = dayStart - DAY_MS;

  const unique = new Map<number, Candle>();

  for (const candle of candles) {
    const time = Number(candle.time);

    if (
      !Number.isFinite(time) ||
      time <= 0 ||
      time >= dayStart ||
      time % DAY_MS !== 0
    ) {
      continue;
    }

    if (
      ![
        candle.open,
        candle.high,
        candle.low,
        candle.close,
      ].every(
        value =>
          Number.isFinite(value) && value > 0
      ) ||
      candle.high < Math.max(
        candle.open,
        candle.close,
        candle.low
      ) ||
      candle.low > Math.min(
        candle.open,
        candle.close
      ) ||
      typeof candle.volume !== "number" ||
      !Number.isFinite(candle.volume) ||
      candle.volume < 0
    ) {
      continue;
    }

    unique.set(time, candle);
  }

  const history = [...unique.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, candle]) => candle);

  const latest = history.at(-1);
  const previous = history.at(-2);

  if (
    history.length < MIN_HISTORY ||
    !latest ||
    !previous
  ) {
    return {
      symbol,
      available: false as const,
      reason: "Insufficient candle history.",
    };
  }

  if (Number(latest.time) !== expectedLatest) {
    return {
      symbol,
      available: false as const,
      reason: "Latest completed daily candle unavailable.",
    };
  }

  if (
    Number(previous.time) !==
    expectedLatest - DAY_MS
  ) {
    return {
      symbol,
      available: false as const,
      reason: "Previous daily candle unavailable.",
    };
  }

  const analysis = getMarketIntelligence(history);

  return {
    symbol,
    available: true as const,
    timeframe: "1D" as const,
    candleTime: Number(latest.time),
    candleCount: history.length,
    close: latest.close,

    dailyChangePercent: Number(
      (
        ((latest.close - previous.close) /
          previous.close) *
        100
      ).toFixed(2)
    ),

    direction: analysis.direction,
    structure: analysis.structure,
    rsi: analysis.rsiAnalysis?.value ?? null,
    conviction: analysis.marketConviction,
    momentumStage: analysis.momentumStage,
    volume: analysis.volumeAnalysis?.volume ?? null,
    nearestSupport: analysis.nearestSupport,
    nearestResistance: analysis.nearestResistance,
  };
}

export type SpotDailyScanResult =
  ReturnType<typeof analyzeSpotDailyMarket>;