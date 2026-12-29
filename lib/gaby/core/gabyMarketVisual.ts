import {
  validateGabyDiagram,
  type GabyDiagram,
  type GabyPriceChart,
} from "./gabyDiagram";

import {
  validateGabyChartDestination,
} from "./gabyChartNavigation";

export type GabyMarketVisual = {
  type: "MARKET_DATA";
  diagram: GabyDiagram;
  timestamps: number[];
  timeframe: string;
  latestCandleMayBeIncomplete: boolean;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
}

function normalizeTimestamp(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) return null;

  if (typeof value === "string" && !value.trim()) return null;

  const numeric = Number(value);

  const time = Number.isFinite(numeric)
    ? numeric < 100000000000
      ? numeric * 1000
      : numeric
    : typeof value === "string"
      ? Date.parse(value)
      : NaN;

  return Number.isSafeInteger(time) &&
    time > 0 &&
    time <= 8640000000000000
      ? time
      : null;
}

function extractCloses(candles: unknown) {
  const closes = new Map<number, number>();

  if (!Array.isArray(candles)) return closes;

  for (const raw of candles) {
    const candle = asRecord(raw);

    if (!candle) continue;

    const time = normalizeTimestamp(candle.time);
    const close = candle.close;

    if (
      time !== null &&
      typeof close === "number" &&
      Number.isFinite(close) &&
      close > 0 &&
      close <= 1000000000000
    ) {
      closes.set(time, close);
    }
  }

  return closes;
}

const marketNames = {
  SPOT: "Spot",
  COINBASE_FUTURES: "US Futures",
  GLOBAL_FUTURES: "Global Futures",
  STOCKS: "US Stocks",
} as const;

export async function buildGabyMarketVisual(
  value: unknown,
  loadMarketData: (requests: unknown) => Promise<unknown>
): Promise<GabyMarketVisual | null> {
  const request = asRecord(value);

  if (!request || request.type !== "MARKET_DATA") return null;

  const { series, candleCount, timeframe, priceScale } = request;

  if (
    !Array.isArray(series) ||
    series.length < 1 ||
    series.length > 3 ||
    typeof candleCount !== "number" ||
    !Number.isSafeInteger(candleCount) ||
    candleCount < 3 ||
    candleCount > 60 ||
    (
      priceScale !== "SHARED" &&
      priceScale !== "INDEPENDENT" &&
      priceScale !== "PERCENTAGE"
    )
  ) return null;

  const destinations = series.map(raw => {
    const item = asRecord(raw);

    return validateGabyChartDestination({
      action: "SET_CHART",
      target: "CHART",
      marketMode: item?.marketMode,
      symbol: item?.symbol,
      timeframe,
    });
  });

  if (destinations.some(item => item === null)) return null;

  const validated = destinations.filter(
    (item): item is NonNullable<typeof item> => item !== null
  );

  const keys = validated.map(
    item => `${item.marketMode}:${item.symbol}`
  );

  if (new Set(keys).size !== keys.length) return null;

  let result: Record<string, unknown> | null;

  try {
    result = asRecord(
      await loadMarketData(
        validated.map(item => ({
          marketMode: item.marketMode,
          symbol: item.symbol,
          timeframe: item.timeframe,
          candleCount: 100,
        }))
      )
    );
  } catch {
    return null;
  }

  if (
    !result ||
    !Array.isArray(result.markets) ||
    result.markets.length !== validated.length
  ) return null;

  const datasets: Array<Map<number, number>> = [];

  for (let index = 0; index < validated.length; index++) {
    const market = asRecord(result.markets[index]);
    const destination = validated[index];

    if (
      !market ||
      market.available !== true ||
      market.marketMode !== destination.marketMode ||
      market.symbol !== destination.symbol ||
      market.timeframe !== destination.timeframe
    ) return null;

    const closes = extractCloses(market.recentCandles);

    if (closes.size < 3) return null;

    datasets.push(closes);
  }

  const timestamps = [...datasets[0].keys()]
    .filter(time => datasets.every(dataset => dataset.has(time)))
    .sort((a, b) => a - b)
    .slice(-candleCount);

  if (timestamps.length < 3) return null;

  const charts: GabyPriceChart[] = validated.map(
    (destination, index) => {
      const prices = timestamps.map(
        time => datasets[index].get(time)!
      );

      const latest = prices[prices.length - 1];

      const currency =
        destination.marketMode === "GLOBAL_FUTURES"
          ? "USDC"
          : "USD";

      return {
        title:
          `${destination.symbol} - ${marketNames[destination.marketMode]}`,

        caption:
          `${timestamps.length} aligned candle closes. ` +
          `Latest displayed close: ${latest.toLocaleString(
            "en-US",
            { maximumSignificantDigits: 10 }
          )} ${currency}.`,

        prices,
        segments: [],
        levels: [],

        annotations: [
          {
            index: prices.indexOf(Math.min(...prices)),
            label: "Lowest displayed close",
            color: "amber",
          },
          {
            index: prices.length - 1,
            label: "Latest displayed close",
            color: "white",
          },
        ],
      };
    }
  );

  const diagram = validateGabyDiagram({
    elements: [],
    priceCharts: charts,
    priceScale,
  });

  if (!diagram) return null;

  return {
    type: "MARKET_DATA",
    diagram,
    timestamps,
    timeframe: validated[0].timeframe,
    latestCandleMayBeIncomplete: true,
  };
}