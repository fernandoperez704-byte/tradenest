import { NextRequest } from "next/server";

import { WATCHLIST } from "@/app/simulator/data/watchlist";
import { STOCK_WATCHLIST } from "@/app/simulator/data/stockWatchlist";
import { COINBASE_FUTURES_PRODUCT_IDS } from "@/app/simulator/data/coinbaseFutures";
import { GLOBAL_FUTURES_SYMBOLS } from "@/lib/market/globalFuturesAssets";

import { getMarketIntelligence } from "@/lib/gabyMarketIntelligence";

import { GET as getSpotCandles } from "@/app/api/candles/route";
import { GET as getUSFuturesCandles } from "@/app/api/futures-candles/route";
import { GET as getGlobalFuturesCandles } from "@/app/api/global-futures-candles/route";
import { GET as getStockCandles } from "@/app/api/stock-candles/route";

const TIMEFRAMES = [
  "1M", "5M", "15M", "30M", "1H", "2H",
  "4H", "6H", "1D", "1W", "1MO",
] as const;

const MAX_MARKET_REQUESTS = 4;

const marketSources = {
  SPOT: getSpotCandles,
  FUTURES: getSpotCandles,
  COINBASE_FUTURES: getUSFuturesCandles,
  GLOBAL_FUTURES: getGlobalFuturesCandles,
  STOCKS: getStockCandles,
};

type MarketMode = keyof typeof marketSources;

function validMarketMode(value: unknown): value is MarketMode {
  return typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(marketSources, value);
}

function supportedSymbol(mode: MarketMode, symbol: string) {
  switch (mode) {
    case "STOCKS":
      return STOCK_WATCHLIST.some(item => item.symbol === symbol);

    case "COINBASE_FUTURES":
      return Object.prototype.hasOwnProperty.call(
        COINBASE_FUTURES_PRODUCT_IDS,
        symbol
      );

    case "GLOBAL_FUTURES":
      return GLOBAL_FUTURES_SYMBOLS.some(item => item === symbol);

    default:
      return WATCHLIST.some(item => item.symbol === symbol);
  }
}

function normalizeMarketSymbol(
  mode: MarketMode,
  symbol: string
): string {
  // Preserve exact supported symbols.
  if (supportedSymbol(mode, symbol)) {
    return symbol;
  }

  // Stock tickers must remain exact.
  if (mode === "STOCKS") {
    return symbol;
  }

  const quoteCurrency =
    mode === "GLOBAL_FUTURES" ? "USDC" : "USD";

  const suffix = new RegExp(
    `[-_/:]?${quoteCurrency}$`
  );

  const baseSymbol = symbol.replace(suffix, "");

  return baseSymbol !== symbol &&
    supportedSymbol(mode, baseSymbol)
      ? baseSymbol
      : symbol;
}

function resolveMarketWithoutChart(
  symbol: string
): MarketMode | null {
  const candidates: MarketMode[] = ["SPOT", "STOCKS"];

  const matches = candidates.filter(mode =>
    supportedSymbol(
      mode,
      normalizeMarketSymbol(mode, symbol)
    )
  );

  return matches.length === 1 ? matches[0] : null;
}

function unavailable(
  marketMode: unknown,
  symbol: unknown,
  timeframe: unknown,
  reason: string
) {
  return {
    available: false,
    marketMode,
    symbol,
    timeframe,
    reason,
  };
}

export function createGabyMarketDataLoader(active: {
  marketMode: unknown;
  symbol: unknown;
}) {
  // Shared only within this Gaby response.
  const cache = new Map<string, Promise<unknown>>();

  async function loadMarket(
    marketMode: MarketMode,
    symbol: string,
    timeframe: string
  ) {
    const url = new URL(
      "https://www.tradenestxacademy.com/"
    );

    url.searchParams.set("symbol", symbol);
    url.searchParams.set("timeframe", timeframe);

    // Invoke the existing server market-data handler.
    const response = await marketSources[marketMode](
      new NextRequest(url)
    );

    if (!response.ok) {
      return unavailable(
        marketMode,
        symbol,
        timeframe,
        "Market data is currently unavailable."
      );
    }

    const data: unknown = await response.json();

    if (!Array.isArray(data)) {
      return unavailable(
        marketMode,
        symbol,
        timeframe,
        "Invalid candle data."
      );
    }

    const validCandles = data.filter(candle =>
      candle &&
      ["open", "high", "low", "close"].every(
        field => typeof candle[field] === "number" &&
          Number.isFinite(candle[field]) &&
          candle[field] > 0
      ) &&
      candle.high >= candle.low &&
      candle.high >= candle.open &&
      candle.high >= candle.close &&
      candle.low <= candle.open &&
      candle.low <= candle.close
    ).slice(-1000);

    if (validCandles.length < 21) {
      return unavailable(
        marketMode,
        symbol,
        timeframe,
        "Insufficient candle history for market analysis."
      );
    }

    const intelligence = getMarketIntelligence(validCandles);
    const latest = validCandles[validCandles.length - 1];

    return {
      available: true,
      marketMode,
      symbol,
      timeframe,
      quoteCurrency:
        marketMode === "GLOBAL_FUTURES" ? "USDC" : "USD",

      fetchedAt: new Date().toISOString(),
      candleCount: validCandles.length,
      latestCandleTime: latest.time,
      latestCandleClose: latest.close,

      latestCandleMayBeIncomplete: true,

      analysis: {
        direction: intelligence.direction,
        structure: intelligence.structure,
        momentum: intelligence.momentumAnalysis,
        rsi: intelligence.rsiAnalysis,
        volume: intelligence.volumeAnalysis,
        nearestSupport: intelligence.nearestSupport,
        nearestResistance: intelligence.nearestResistance,
        conviction: intelligence.marketConviction,
        extension: intelligence.maStructureExtension,
        momentumStage: intelligence.momentumStage,
        bouncePressure: intelligence.bouncePressure,
      },

      history: validCandles,
    };
  }

  return async function load(requests: unknown) {
    if (
      !Array.isArray(requests) ||
      requests.length === 0 ||
      requests.length > MAX_MARKET_REQUESTS
    ) {
      return {
        error: "Request between one and four relevant market datasets.",
      };
    }

    const results = await Promise.all(
      requests.map(async request => {
        const symbolValue = request?.symbol ?? active.symbol;

        const requestedSymbol =
          typeof symbolValue === "string"
            ? symbolValue.trim().toUpperCase()
            : "";

        const mode = request?.marketMode === "CURRENT"
          ? validMarketMode(active.marketMode)
            ? active.marketMode
            : resolveMarketWithoutChart(requestedSymbol)
          : request?.marketMode;

        const symbol = validMarketMode(mode)
          ? normalizeMarketSymbol(mode, requestedSymbol)
          : requestedSymbol;

        const timeframe = request?.timeframe;

        const count = request?.candleCount ?? null;

        if (
          !validMarketMode(mode) ||
          !supportedSymbol(mode, symbol) ||
          !TIMEFRAMES.some(item => item === timeframe) ||
          (
            count !== null &&
            (!Number.isSafeInteger(count) || count < 1 || count > 100)
          )
        ) {
          return unavailable(mode, symbol, timeframe, "Unsupported market data request.");
        }

        if (
          mode === "STOCKS" &&
          (timeframe === "1W" || timeframe === "1MO")
        ) {
          return unavailable(
            mode,
            symbol,
            timeframe,
            "This timeframe is not currently supported for Stocks."
          );
        }

        const key = `${mode}:${symbol}:${timeframe}`;

        if (!cache.has(key)) {
          if (cache.size >= MAX_MARKET_REQUESTS) {
            return unavailable(
              mode, symbol, timeframe, "Market retrieval limit reached."
            );
          }

          cache.set(
            key,
            loadMarket(mode, symbol, timeframe).catch(() =>
              unavailable(
                mode, symbol, timeframe, "Market data retrieval failed."
              )
            )
          );
        }

        const result = await cache.get(key) as Record<string, unknown>;

        if (!result.available) return result;

        const { history, ...summary } = result;

        return {
          ...summary,
          ...(count !== null && Array.isArray(history)
            ? { recentCandles: history.slice(-count) }
            : {}),
        };
      })
    );

    return { markets: results };
  };
}