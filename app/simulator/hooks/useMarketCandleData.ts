"use client";

import {
  useEffect,
  type RefObject,
  type Dispatch,
  type SetStateAction,
} from "react";

import {
  COINBASE_SPOT_PRODUCT_IDS,
} from "@/lib/market/cryptoAssets";

import {
  subscribeToCoinbaseMarket,
} from "@/lib/market/coinbaseWebSocket";

import {
  getMarketIntelligence,
} from "@/lib/gabyMarketIntelligence";

import {
  COINBASE_FUTURES_PRODUCT_IDS,
} from "../data/coinbaseFutures";

import {
  createCoinbaseFuturesOrderBook,
} from "../data/coinbaseFuturesOrderBook";

import {
  normalizeGlobalFuturesChartSeed,
  type GlobalFuturesChartSeed,
} from "./useGlobalFuturesLiveCandles";

import type { CoinbaseTopOfBook } from "./useCoinbaseFuturesTopOfBook";
import type { PricePoint, AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";

const COINBASE_PRODUCT_IDS = COINBASE_SPOT_PRODUCT_IDS;

type MarketCandleDataOptions = {
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  selectedCoin: AssetSymbol;
  selectedStock: StockSymbol;
  selectedSymbol: AssetSymbol | StockSymbol;
  selectedTimeframe: string;
  simulatorReady: boolean;

  setCandlesReadyFor: Dispatch<SetStateAction<string>>;
  setHistory: Dispatch<SetStateAction<PricePoint[]>>;
  setTimeframeStructures: Dispatch<SetStateAction<Record<string, any>>>;
  setGlobalFuturesChartSeed: Dispatch<SetStateAction<GlobalFuturesChartSeed | null>>;

  initialRangeKeyRef: RefObject<string>;
  loadedHistoryRef: RefObject<{ chartKey: string } | null>;

  updatePrices: () => Promise<unknown>;
  updateStockPrices: () => Promise<unknown>;

  setTopOfBook: Dispatch<SetStateAction<CoinbaseTopOfBook>>;
  setPrices: Dispatch<SetStateAction<Partial<Record<AssetSymbol, number>>>>;

  publishCoinbaseFuturesRiskBook: (
    symbol: AssetSymbol,
    book: CoinbaseTopOfBook
  ) => void;

  getCurrentCandleStart: (timeframe: string) => number;
  getTimeframeMs: (timeframe: string) => number;
};

export function useMarketCandleData({
  marketMode,
  selectedCoin,
  selectedStock,
  selectedSymbol,
  selectedTimeframe,
  simulatorReady,
  setCandlesReadyFor,
  setHistory,
  setTimeframeStructures,
  setGlobalFuturesChartSeed,
  initialRangeKeyRef,
  loadedHistoryRef,
  updatePrices,
  updateStockPrices,
  setTopOfBook,
  setPrices,
  publishCoinbaseFuturesRiskBook,
  getCurrentCandleStart,
  getTimeframeMs,
}: MarketCandleDataOptions) {
useEffect(() => {
  if (!simulatorReady) return;

  let cancelled = false;

  async function loadCandles() {
    const candleKey = `${marketMode}-${selectedSymbol}-${selectedTimeframe}`;

    try {
setCandlesReadyFor("");
setHistory([]);
setTimeframeStructures({});

initialRangeKeyRef.current = "";
loadedHistoryRef.current = null;
setGlobalFuturesChartSeed(null);

if (marketMode === "STOCKS") await updateStockPrices();
else await updatePrices();

const candleUrl =
  marketMode === "GLOBAL_FUTURES"
    ? `/api/global-futures-candles?symbol=${selectedCoin}&timeframe=${selectedTimeframe}&live=1&t=${Date.now()}`
    : marketMode === "STOCKS"
    ? `/api/stock-candles?symbol=${selectedStock}&timeframe=${selectedTimeframe}&t=${Date.now()}`
    : marketMode === "COINBASE_FUTURES"
    ? `/api/futures-candles?symbol=${selectedCoin}&timeframe=${selectedTimeframe}&t=${Date.now()}`
    : `/api/candles?symbol=${selectedCoin}&timeframe=${selectedTimeframe}&t=${Date.now()}`;

const response = await fetch(candleUrl, { cache: "no-store" });

const payload = await response.json();

if (cancelled) return;

const globalSeed =
  marketMode === "GLOBAL_FUTURES"
    ? normalizeGlobalFuturesChartSeed(
        payload,
        selectedCoin,
        selectedTimeframe
      )
    : null;

if (marketMode === "GLOBAL_FUTURES" && !globalSeed) {
  throw new Error("Invalid Global Futures chart history.");
}

const data =
  marketMode === "GLOBAL_FUTURES"
    ? globalSeed?.candles
    : payload;

if (!Array.isArray(data)) {
  console.log("Candles API returned:", data);
  return;
}

loadedHistoryRef.current = { chartKey: candleKey };
setHistory(data);

if (globalSeed) {
  setGlobalFuturesChartSeed(globalSeed);
}

const intelligence = getMarketIntelligence(data);

setTimeframeStructures((prev) => ({
  ...prev,

  [selectedTimeframe]: {
    direction: intelligence.direction,

    structure: intelligence.structure,

    momentum:
      intelligence.momentumAnalysis?.momentum,

    conviction:
      intelligence.marketConviction,

    extension:
      intelligence.maStructureExtension,

    bouncePressure:
      intelligence.bouncePressure,

    momentumStage:
      intelligence.momentumStage,
  },
}));

const higherTimeframeMap: Record<string, string[]> = {
  "1M": ["5M", "15M"],
  "5M": ["15M", "1H"],
  "15M": ["30M", "1H"],
  "30M": ["1H", "2H"],
  "1H": ["2H", "4H"],
  "2H": ["4H", "6H"],
  "4H": ["6H", "1D"],
  "6H": ["1D"],
  "1D": ["1W"],
  "1W": ["1MO"],
  "1MO": [],
};

const higherTimeframes = higherTimeframeMap[selectedTimeframe] ?? [];

for (const timeframe of higherTimeframes) {
  const higherTimeframeUrl =
    marketMode === "GLOBAL_FUTURES"
      ? `/api/global-futures-candles?symbol=${selectedCoin}&timeframe=${timeframe}&t=${Date.now()}`
      : marketMode === "COINBASE_FUTURES"
      ? `/api/futures-candles?symbol=${selectedCoin}&timeframe=${timeframe}&t=${Date.now()}`
      : marketMode === "STOCKS"
      ? `/api/stock-candles?symbol=${selectedStock}&timeframe=${timeframe}&t=${Date.now()}`
      : `/api/candles?symbol=${selectedCoin}&timeframe=${timeframe}&t=${Date.now()}`;

  const higherResponse = await fetch(
    higherTimeframeUrl,
    { cache: "no-store" }
  );

  const higherData = await higherResponse.json();

  if (cancelled) return;

  if (!Array.isArray(higherData)) continue;

  const higherIntelligence =
    getMarketIntelligence(higherData);

  setTimeframeStructures((prev) => ({
    ...prev,

    [timeframe]: {
      direction: higherIntelligence.direction,
      structure: higherIntelligence.structure,
      momentum:
        higherIntelligence.momentumAnalysis?.momentum,
      conviction:
        higherIntelligence.marketConviction,
      extension:
        higherIntelligence.maStructureExtension,
      bouncePressure:
        higherIntelligence.bouncePressure,
      momentumStage:
        higherIntelligence.momentumStage,
    },
  }));
}

if (cancelled) return;

setCandlesReadyFor(candleKey);
    } catch (error) {
      if (!cancelled) {
        console.error("Failed to load candles:", error);
      }
    }
  }

  loadCandles();

  return () => {
    cancelled = true;
  };
}, [marketMode, selectedCoin, selectedStock, selectedTimeframe, simulatorReady]);

useEffect(() => {
  if (
    marketMode === "STOCKS" ||
    marketMode === "GLOBAL_FUTURES"
  ) return;
  if (!simulatorReady) {
    return;
  }

  if (marketMode === "COINBASE_FUTURES") {
    setTopOfBook({
      bestBid: null,
      bestAsk: null,
      mid: null,
    });
  }

const productId =
  marketMode === "COINBASE_FUTURES"
    ? COINBASE_FUTURES_PRODUCT_IDS[
        selectedCoin as keyof typeof COINBASE_FUTURES_PRODUCT_IDS
      ]
    : COINBASE_PRODUCT_IDS[selectedCoin];


  if (!productId) {
    return;
  }

let pageCached = false;

const handlePageHide = (event: PageTransitionEvent) => {
  if (!event.persisted) return;

  pageCached = true;
};

const handlePageShow = (event: PageTransitionEvent) => {
  if (!event.persisted) return;

  window.location.reload();
};

window.addEventListener("pagehide", handlePageHide);
window.addEventListener("pageshow", handlePageShow);

let futuresOrderBook = createCoinbaseFuturesOrderBook();

  const unsubscribe = subscribeToCoinbaseMarket(
    productId,
    marketMode === "COINBASE_FUTURES"
      ? "level2"
      : "market_trades",
    (message) => {
    try {

if (
  marketMode === "COINBASE_FUTURES" &&
  message.channel === "l2_data"
) {
  let updates: any[] = [];

  for (const event of message.events ?? []) {
    if (event.type === "snapshot") {
      futuresOrderBook = createCoinbaseFuturesOrderBook();
      updates = [];
    }

    updates.push(...(event.updates ?? []));
  }

const book = futuresOrderBook.applyUpdates(updates);
setTopOfBook(book);

publishCoinbaseFuturesRiskBook(selectedCoin, book);

if (book.mid !== null) {
  const mid = book.mid;
  const livePrice = mid;

  setPrices((prev) => ({
    ...prev,
    [selectedCoin]: livePrice,
  }));

setHistory((prev) => {
  if (!prev.length) return prev;

  const updated = [...prev];
  const last = updated.at(-1)!;
  const candleStart = getCurrentCandleStart(selectedTimeframe);

  if (candleStart > Number(last.time)) {
    updated.push({ time: String(candleStart), price: livePrice, open: livePrice, high: livePrice, low: livePrice, close: livePrice, volume: 0 });
  } else {
    updated[updated.length - 1] = { ...last, price: livePrice, close: livePrice, high: Math.max(Number(last.high), livePrice), low: Math.min(Number(last.low), livePrice) };
  }

  return updated;
});

}

  return;
}

if (
  message.channel !== "market_trades" &&
  message.channel !== "l2_data"
) {
  return;
}

      const events = Array.isArray(message.events)
        ? message.events
        : [];

      const trades = events.flatMap(
        (marketEvent: any) =>
          Array.isArray(marketEvent.trades)
            ? marketEvent.trades
            : []
      );

      if (trades.length === 0) {
        return;
      }

      setHistory((previousHistory) => {
        if (previousHistory.length === 0) {
          return previousHistory;
        }

        const updatedHistory = [
          ...previousHistory,
        ];

        const timeframeMs =
          getTimeframeMs(selectedTimeframe);

        for (const trade of trades) {
          if (trade.product_id !== productId) {
            continue;
          }

          const tradePrice = Number(
            trade.price
          );

          const tradeSize = Number(
            trade.size
          );

          const tradeTime = new Date(
            trade.time
          ).getTime();

          if (
            !Number.isFinite(tradePrice) ||
            !Number.isFinite(tradeSize) ||
            !Number.isFinite(tradeTime)
          ) {
            continue;
          }

          const candleStart =
            selectedTimeframe === "1MO"
              ? Date.UTC(
                  new Date(tradeTime).getUTCFullYear(),
                  new Date(tradeTime).getUTCMonth(),
                  1
                )
              : selectedTimeframe === "1W"
              ? Date.UTC(
                  new Date(tradeTime).getUTCFullYear(),
                  new Date(tradeTime).getUTCMonth(),
                  new Date(tradeTime).getUTCDate() -
                    ((new Date(tradeTime).getUTCDay() + 6) % 7)
                )
              : Math.floor(tradeTime / timeframeMs) * timeframeMs;

          const lastCandle =
            updatedHistory[
              updatedHistory.length - 1
            ];

          const lastCandleTime =
            Number(lastCandle.time);

          if (candleStart > lastCandleTime) {
            updatedHistory.push({
              time: String(candleStart),
              price: tradePrice,
              open: tradePrice,
              high: tradePrice,
              low: tradePrice,
              close: tradePrice,
              volume: tradeSize,
            });

            continue;
          }

          if (candleStart === lastCandleTime) {
            updatedHistory[
              updatedHistory.length - 1
            ] = {
              ...lastCandle,
              price: tradePrice,
              close: tradePrice,
              high: Math.max(
                lastCandle.high,
                tradePrice
              ),
              low: Math.min(
                lastCandle.low,
                tradePrice
              ),
              volume:
                Number(
                  lastCandle.volume ?? 0
                ) + tradeSize,
            };
          }
        }

        return updatedHistory;
      });

      const latestTrade =
        trades[trades.length - 1];

      const latestPrice = Number(
        latestTrade?.price
      );

      if (Number.isFinite(latestPrice)) {
        setPrices((previousPrices) => ({
          ...previousPrices,
          [selectedCoin]: latestPrice,
        }));
      }
    } catch (error) {
      console.error(
        "Coinbase WebSocket message failed:",
        error
      );
    }
    }
  );

return () => {
  window.removeEventListener("pagehide", handlePageHide);
  window.removeEventListener("pageshow", handlePageShow);

  unsubscribe(pageCached);
};

}, [
  marketMode,
  selectedCoin,
  selectedTimeframe,
  simulatorReady,
]);


}
