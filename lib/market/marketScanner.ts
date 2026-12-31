import {
  getMarketIntelligence,
  type Candle,
} from "@/lib/gabyMarketIntelligence";

const DAY_MS = 86_400_000;
const MIN_HISTORY = 100;

function analyzeCompletedDailyMarket(
  symbol: string,
  candles: Candle[],
  expectedLatest: number,
  expectedPrevious: number,
  getCompletedKey: (time: number) => number | null
) {
  const unique = new Map<number, Candle>();

  for (const candle of candles) {
    const time = Number(candle.time);

    if (!Number.isFinite(time) || time <= 0) {
      continue;
    }

    const sessionKey = getCompletedKey(time);

    if (sessionKey === null) continue;

    if (
      ![
        candle.open,
        candle.high,
        candle.low,
        candle.close,
      ].every(value => Number.isFinite(value) && value > 0) ||
      candle.high < Math.max(
        candle.open,
        candle.close,
        candle.low
      ) ||
      candle.low > Math.min(
        candle.open,
        candle.close,
        candle.high
      ) ||
      typeof candle.volume !== "number" ||
      !Number.isFinite(candle.volume) ||
      candle.volume < 0
    ) {
      continue;
    }

    unique.set(sessionKey, candle);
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

  if (
    getCompletedKey(Number(latest.time)) !== expectedLatest
  ) {
    return {
      symbol,
      available: false as const,
      reason: "Latest completed daily candle unavailable.",
    };
  }

  if (
    getCompletedKey(Number(previous.time)) !== expectedPrevious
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
          previous.close) * 100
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

export function analyzeSpotDailyMarket(
  symbol: string,
  candles: Candle[],
  now = Date.now()
) {
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;
  const expectedLatest = dayStart - DAY_MS;

  return analyzeCompletedDailyMarket(
    symbol,
    candles,
    expectedLatest,
    expectedLatest - DAY_MS,
    time =>
      time < dayStart && time % DAY_MS === 0
        ? time
        : null
  );
}

const stockDateFormatter = new Intl.DateTimeFormat(
  "en-US",
  {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }
);

export function getStockSessionDate(time: number): string {
  if (
    !Number.isFinite(time) ||
    !Number.isFinite(new Date(time).getTime())
  ) {
    return "";
  }

  const parts = stockDateFormatter.formatToParts(
    new Date(time)
  );

  const part = (type: string) =>
    parts.find(item => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getCompletedStockSessionDates(
  calendarDates: string[],
  now = Date.now()
): string[] {
  const today = getStockSessionDate(now);

  return [...new Set(calendarDates)]
    .filter(date => {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        date >= today
      ) {
        return false;
      }

      const time = Date.parse(`${date}T00:00:00Z`);

      return (
        Number.isFinite(time) &&
        new Date(time).toISOString().slice(0, 10) === date
      );
    })
    .sort();
}

export function analyzeStockDailyMarket(
  symbol: string,
  candles: Candle[],
  calendarDates: string[],
  now = Date.now()
) {
  const completedDates = getCompletedStockSessionDates(
    calendarDates,
    now
  );

  const latestDate = completedDates.at(-1);
  const previousDate = completedDates.at(-2);

  if (!latestDate || !previousDate) {
    return {
      symbol,
      available: false as const,
      reason: "Completed stock market calendar unavailable.",
    };
  }

  const completedSet = new Set(completedDates);

  return analyzeCompletedDailyMarket(
    symbol,
    candles,
    Date.parse(`${latestDate}T00:00:00Z`),
    Date.parse(`${previousDate}T00:00:00Z`),
    time => {
      const date = getStockSessionDate(time);

      return completedSet.has(date)
        ? Date.parse(`${date}T00:00:00Z`)
        : null;
    }
  );
}

export type SpotDailyScanResult =
  ReturnType<typeof analyzeSpotDailyMarket>;

export type StockDailyScanResult =
  ReturnType<typeof analyzeStockDailyMarket>;
