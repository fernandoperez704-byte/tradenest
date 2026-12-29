"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { PricePoint } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";

export type StockQuote = {
  bestBid: number | null;
  bestAsk: number | null;
  bidSizeLots: number | null;
  askSizeLots: number | null;
  spread: number | null;
  mid: number | null;
  timestamp: string;
  source: "ALPACA_IEX";
  delivery: "SNAPSHOT" | "STREAM" | "LAST_KNOWN";
};

type StockQuotes = Partial<Record<StockSymbol, StockQuote>>;

function normalizeStockQuote(
  value: unknown,
  delivery: StockQuote["delivery"]
): StockQuote | null {
  if (!value || typeof value !== "object") return null;

  const quote = value as Record<string, unknown>;

  if (
    quote.source !== "ALPACA_IEX" ||
    typeof quote.timestamp !== "string" ||
    !Number.isFinite(Date.parse(quote.timestamp))
  ) return null;

  function validPrice(value: unknown): number | null {
    return typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0
      ? value
      : null;
  }

  function validSize(value: unknown): number | null {
    return typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value > 0
      ? value
      : null;
  }

  const bidSizeLots = validSize(quote.bidSizeLots);
  const askSizeLots = validSize(quote.askSizeLots);

  const bestBid = bidSizeLots !== null
    ? validPrice(quote.bestBid)
    : null;

  const bestAsk = askSizeLots !== null
    ? validPrice(quote.bestAsk)
    : null;

  const validSpread =
    bestBid !== null &&
    bestAsk !== null &&
    bestAsk >= bestBid;

  return {
    bestBid,
    bestAsk,
    bidSizeLots: bestBid !== null ? bidSizeLots : null,
    askSizeLots: bestAsk !== null ? askSizeLots : null,
    spread: validSpread
      ? Number((bestAsk! - bestBid!).toFixed(8))
      : null,
    mid: validSpread
      ? (bestAsk! + bestBid!) / 2
      : null,
    timestamp: quote.timestamp,
    source: "ALPACA_IEX",
    delivery,
  };
}

function mergeStockQuotes(
  previous: StockQuotes,
  incoming: StockQuotes
): StockQuotes {
  const next = { ...previous };

  for (const [key, quote] of Object.entries(incoming)) {
    if (!quote) continue;

    const symbol = key as StockSymbol;
    const existing = previous[symbol];

    if (existing) {
      const oldTime = Date.parse(existing.timestamp);
      const newTime = Date.parse(quote.timestamp);

      if (newTime < oldTime) continue;

      if (
        newTime === oldTime &&
        existing.delivery === "STREAM" &&
        quote.delivery !== "STREAM"
      ) continue;
    }

    next[symbol] = quote;
  }

  return next;
}

export function isStockQuoteLive(
  quote: StockQuote | null | undefined,
  marketOpen: boolean,
  now = Date.now()
): boolean {
  if (!marketOpen || quote?.delivery !== "STREAM") {
    return false;
  }

  const age = now - Date.parse(quote.timestamp);

  return Number.isFinite(age) && age >= -2000 && age <= 15000;
}

type StockDailyStats = {
  previousClose: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  dayBarTime: string | null;
  previousDayBarTime: string | null;
};

type Props = {
  enabled: boolean;
  monitoringEnabled?: boolean;
  simulatorReady: boolean;
  selectedStock: StockSymbol;
  selectedTimeframe: string;
  history: PricePoint[];
  candlesReadyFor: string;
  setHistory: Dispatch<SetStateAction<PricePoint[]>>;
};

export function useStockMarket({
  enabled,
  monitoringEnabled = false,
  simulatorReady,
  selectedStock,
  selectedTimeframe,
  history,
  candlesReadyFor,
  setHistory,
}: Props) {
  const [stockPrices, setStockPrices] = useState<Partial<Record<StockSymbol, number>>>({});
  const [previousStockPrices, setPreviousStockPrices] = useState<Partial<Record<StockSymbol, number>>>({});
  const [stockDailyStats, setStockDailyStats] =
    useState<Partial<Record<StockSymbol, StockDailyStats>>>({});

  const [stockQuotes, setStockQuotes] =
    useState<StockQuotes>({});

  const feedEnabled = enabled || monitoringEnabled;

  const [stockMarketEndsAt, setStockMarketEndsAt] =
    useState<number | null>(null);

  const [stockMarketOpen, setStockMarketOpen] = useState(false);
const [stockNextOpen, setStockNextOpen] = useState<string | null>(null);


  const chartKey = `STOCKS-${selectedStock}-${selectedTimeframe}`;

  const activeChartRef = useRef<{
    key: string;
    history: PricePoint[];
  }>({
    key: "",
    history: [],
  });

  const lastTradeArrivalRef = useRef<
    Partial<Record<StockSymbol, number>>
  >({});

  useLayoutEffect(() => {
    activeChartRef.current = {
      key:
        enabled &&
        simulatorReady &&
        candlesReadyFor === chartKey
          ? chartKey
          : "",
      history,
    };
  }, [
    enabled,
    simulatorReady,
    candlesReadyFor,
    chartKey,
    history,
  ]);

  async function updateStockPrices(includePrices = true) {
    try {
      const response = await fetch("/api/stock-prices");
      const data = await response.json();

      if (!Array.isArray(data)) throw new Error("Invalid stock price data");

      const realPrices: Partial<Record<StockSymbol, number>> = {};
      const dailyStats: Partial<Record<StockSymbol, StockDailyStats>> = {};
      const snapshotQuotes: StockQuotes = {};

      function validPrice(value: unknown): number | null {
        return typeof value === "number" &&
          Number.isFinite(value) &&
          value > 0
          ? value
          : null;
      }

      for (const item of data) {
        if (!item || typeof item.symbol !== "string") continue;

        const symbol = item.symbol as StockSymbol;
        const price = validPrice(item.price);

        const quote = normalizeStockQuote(
          item.quote,
          "SNAPSHOT"
        );

        if (quote) snapshotQuotes[symbol] = quote;

        if (price !== null) realPrices[symbol] = price;

        dailyStats[symbol] = {
          previousClose: validPrice(item.previousClose),
          dayHigh: validPrice(item.dayHigh),
          dayLow: validPrice(item.dayLow),
          dayBarTime:
            typeof item.dayBarTime === "string"
              ? item.dayBarTime
              : null,
          previousDayBarTime:
            typeof item.previousDayBarTime === "string"
              ? item.previousDayBarTime
              : null,
        };
      }

      setStockDailyStats(dailyStats);

      setStockQuotes((previous) =>
        mergeStockQuotes(previous, snapshotQuotes)
      );

      if (includePrices) {
        setStockPrices((prev) => {
          setPreviousStockPrices(prev);
          return { ...prev, ...realPrices };
        });
      }
    } catch (error) {
      console.error("Stock price update failed:", error);
    }
  }

useEffect(() => {
  if (!feedEnabled) return;

  const timer = setTimeout(() => {
    updateStockPrices();
  }, 0);

  return () => clearTimeout(timer);
}, [feedEnabled]);

useEffect(() => {
  if (!feedEnabled) return;

  let stopped = false;
  let busy = false;
  let previousMarketOpen: boolean | null = null;
  const controller = new AbortController();

  async function refreshMarketStatus(forceStats = false) {
    if (
      stopped ||
      busy ||
      document.visibilityState !== "visible"
    ) return;

    busy = true;

    try {
      const response = await fetch(
        "/api/stock-market-status",
        {
          cache: "no-store",
          signal: controller.signal,
        }
      );

      if (!response.ok) throw new Error("Stock clock unavailable");

      const data = await response.json();

      if (stopped) return;

      const isOpen = Boolean(data.isOpen);

      if (
        forceStats ||
        (
          previousMarketOpen !== null &&
          (isOpen || previousMarketOpen)
        )
      ) {
        // Refresh daily facts without overwriting WebSocket prices.
        void updateStockPrices(false);
      }

      previousMarketOpen = isOpen;

      const closingTime =
        typeof data.nextClose === "string"
          ? Date.parse(data.nextClose)
          : NaN;

      setStockMarketEndsAt(
        isOpen && Number.isFinite(closingTime)
          ? closingTime
          : null
      );

      setStockMarketOpen(isOpen);
      setStockNextOpen(data.nextOpen ?? null);
    } catch {
      if (!stopped) {
        setStockMarketOpen(false);
        setStockMarketEndsAt(null);
        setStockNextOpen(null);
      }
    } finally {
      busy = false;
    }
  }

  void refreshMarketStatus();

  const timer = window.setInterval(
    refreshMarketStatus,
    60_000
  );

  const refreshVisibleStatus = () => {
    if (document.visibilityState === "visible") {
      void refreshMarketStatus(true);
    }
  };

  document.addEventListener(
    "visibilitychange",
    refreshVisibleStatus
  );

  return () => {
    stopped = true;
    controller.abort();
    window.clearInterval(timer);

    document.removeEventListener(
      "visibilitychange",
      refreshVisibleStatus
    );
  };
}, [feedEnabled]);

useEffect(() => {
  if (!feedEnabled || !simulatorReady) return;

  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  let pendingQuotes: StockQuotes = {};
  let quoteTimer: ReturnType<typeof setTimeout> | null = null;

  function clearQuoteBuffer() {
    if (quoteTimer !== null) {
      clearTimeout(quoteTimer);
      quoteTimer = null;
    }

    pendingQuotes = {};
  }

  function invalidateStreamingQuotes() {
    clearQuoteBuffer();

    setStockQuotes((previous) => {
      const next = { ...previous };

      for (const [key, quote] of Object.entries(previous)) {
        if (quote?.delivery !== "STREAM") continue;

        next[key as StockSymbol] = {
          ...quote,
          delivery: "LAST_KNOWN",
        };
      }

      return next;
    });
  }

  function queueQuote(symbol: StockSymbol, quote: StockQuote) {
    pendingQuotes = mergeStockQuotes(
      pendingQuotes,
      { [symbol]: quote }
    );

    if (quoteTimer !== null) return;

    quoteTimer = setTimeout(() => {
      quoteTimer = null;
      if (stopped) return;

      const incoming = pendingQuotes;
      pendingQuotes = {};

      setStockQuotes((previous) =>
        mergeStockQuotes(previous, incoming)
      );
    }, 100);
  }

  const connect = () => {
    if (stopped) return;

    socket = new WebSocket("wss://tradenest-production.up.railway.app");

    socket.onmessage = (event) => {
      try {
        if (stopped) return;

        const message = JSON.parse(event.data);

        if (message.type === "quoteStatus") {
          if (message.connected === false) {
            invalidateStreamingQuotes();
          }

          return;
        }

        if (message.type === "quote") {
          if (
            typeof message.symbol !== "string" ||
            !/^[A-Z]{1,8}$/.test(message.symbol)
          ) return;

          const quote = normalizeStockQuote(
            message,
            "STREAM"
          );

          if (quote) {
            queueQuote(message.symbol as StockSymbol, quote);
          }

          return;
        }

        if (message.type !== "trade") return;

        const symbol = message.symbol as StockSymbol;
        const tradePrice = Number(message.price);
        const tradeTime = new Date(message.time).getTime();
        if (!Number.isFinite(tradePrice) || !Number.isFinite(tradeTime)) return;

        setStockPrices((prev) => {
          setPreviousStockPrices(prev);
          return { ...prev, [symbol]: tradePrice };
        });

        lastTradeArrivalRef.current[symbol] = Date.now();
      } catch (error) {
        console.error("Stock WebSocket message failed:", error);
      }
    };

    socket.onerror = () => console.warn("Stock WebSocket connection error.");

    socket.onclose = () => {
      if (stopped) return;

      invalidateStreamingQuotes();

      reconnectTimer = setTimeout(connect, 5000);
    };
  };

  connect();

  return () => {
    stopped = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    invalidateStreamingQuotes();
    socket?.close();
  };
}, [feedEnabled, simulatorReady, setHistory]);

useEffect(() => {
  if (
    !enabled ||
    !simulatorReady ||
    candlesReadyFor !== chartKey
  ) return;

  let stopped = false;
  let busy = false;
  let lastAttempt = 0;
  let processedTradeAt = 0;

  const controller = new AbortController();

  async function loadCandles(recent: boolean) {
    const response = await fetch(
      `/api/stock-candles?symbol=${encodeURIComponent(selectedStock)}&timeframe=${encodeURIComponent(selectedTimeframe)}${recent ? "&recent=1" : ""}`,
      {
        cache: "no-store",
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      throw new Error("Stock candles unavailable");
    }

    const data = await response.json();

    if (
      !Array.isArray(data) ||
      !data.length ||
      !data.every((candle) =>
        candle &&
        Number.isFinite(Number(candle.time)) &&
        Number.isFinite(candle.open) &&
        Number.isFinite(candle.high) &&
        Number.isFinite(candle.low) &&
        Number.isFinite(candle.close) &&
        Number.isFinite(candle.volume)
      )
    ) {
      throw new Error("Invalid stock candle data");
    }

    return data as PricePoint[];
  }

  async function refreshCandles(force = false) {
    const tradeAt =
      lastTradeArrivalRef.current[selectedStock] ?? 0;

    if (
      stopped ||
      busy ||
      document.visibilityState !== "visible" ||
      activeChartRef.current.key !== chartKey ||
      Date.now() - lastAttempt < 30_000 ||
      (!force && !stockMarketOpen && tradeAt <= processedTradeAt)
    ) return;

    busy = true;
    lastAttempt = Date.now();

    try {
      let incoming = await loadCandles(true);

      if (
        stopped ||
        activeChartRef.current.key !== chartKey
      ) return;

      const existing = activeChartRef.current.history;

      const lastExisting = existing[existing.length - 1];
      const lastIncoming = incoming[incoming.length - 1];

      const existingTimes = new Set(
        existing.map((candle) => Number(candle.time))
      );

      const hasOverlap = incoming.some(
        (candle) => existingTimes.has(Number(candle.time))
      );

      // Recover missing history after a long interruption.
      if (
        lastExisting &&
        Number(lastIncoming.time) > Number(lastExisting.time) &&
        !hasOverlap
      ) {
        incoming = await loadCandles(false);
      }

      if (
        stopped ||
        activeChartRef.current.key !== chartKey
      ) return;

      setHistory((previous) => {
        if (
          stopped ||
          activeChartRef.current.key !== chartKey ||
          !previous.length
        ) return previous;

        const merged = new Map(
          previous.map((candle) => [
            Number(candle.time),
            candle,
          ])
        );

        let changed = false;

        for (const candle of incoming) {
          const time = Number(candle.time);
          const old = merged.get(time);

          if (
            old &&
            old.open === candle.open &&
            old.high === candle.high &&
            old.low === candle.low &&
            old.close === candle.close &&
            old.volume === candle.volume &&
            old.price === candle.price
          ) continue;

          merged.set(time, candle);
          changed = true;
        }

        return changed
          ? Array.from(merged.values()).sort(
              (a, b) => Number(a.time) - Number(b.time)
            )
          : previous;
      });

      processedTradeAt = tradeAt;
    } catch (error) {
      if (!stopped) {
        console.warn("Stock candle refresh failed:", error);
      }
    } finally {
      busy = false;
    }
  }

  const refreshVisible = () => {
    if (document.visibilityState === "visible") {
      void refreshCandles(true);
    }
  };

  void refreshCandles(true);

  const timer = window.setInterval(
    () => void refreshCandles(),
    30_000
  );

  document.addEventListener(
    "visibilitychange",
    refreshVisible
  );

  return () => {
    stopped = true;
    controller.abort();
    window.clearInterval(timer);

    document.removeEventListener(
      "visibilitychange",
      refreshVisible
    );
  };
}, [
  enabled,
  simulatorReady,
  selectedStock,
  selectedTimeframe,
  candlesReadyFor,
  chartKey,
  stockMarketOpen,
  setHistory,
]);

const stockDayChanges: Partial<Record<StockSymbol, number>> = {};

for (const [key, stats] of Object.entries(stockDailyStats)) {
  const symbol = key as StockSymbol;
  const price = stockPrices[symbol];

  if (
    stats.previousClose !== null &&
    stats.previousClose > 0 &&
    typeof price === "number" &&
    Number.isFinite(price) &&
    price > 0
  ) {
    stockDayChanges[symbol] =
      ((price - stats.previousClose) / stats.previousClose) * 100;
  }
}

return {
  stockPrices,
  stockDailyStats,
  stockQuotes,
  stockDayChanges,
  previousStockPrices,
  stockMarketOpen,
  stockNextOpen,
  stockMarketEndsAt,
  updateStockPrices,
};

}