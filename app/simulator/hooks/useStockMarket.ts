"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { PricePoint } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";

type Props = {
  enabled: boolean;
  simulatorReady: boolean;
  selectedStock: StockSymbol;
  selectedTimeframe: string;
  history: PricePoint[];
  candlesReadyFor: string;
  setHistory: Dispatch<SetStateAction<PricePoint[]>>;
};

export function useStockMarket({
  enabled,
  simulatorReady,
  selectedStock,
  selectedTimeframe,
  history,
  candlesReadyFor,
  setHistory,
}: Props) {
  const [stockPrices, setStockPrices] = useState<Partial<Record<StockSymbol, number>>>({});
  const [previousStockPrices, setPreviousStockPrices] = useState<Partial<Record<StockSymbol, number>>>({});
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

  async function updateStockPrices() {
    try {
      const response = await fetch("/api/stock-prices");
      const data = await response.json();

      if (!Array.isArray(data)) throw new Error("Invalid stock price data");

      const realPrices = data.reduce((acc: Partial<Record<StockSymbol, number>>, item: { symbol: string; price: number | string | null }) => {
        if (item.price != null) acc[item.symbol as StockSymbol] = Number(item.price);
        return acc;
      }, {});

      setStockPrices((prev) => {
        setPreviousStockPrices(prev);
        return { ...prev, ...realPrices };
      });
    } catch (error) {
      console.error("Stock price update failed:", error);
    }
  }

useEffect(() => {
  if (!enabled) return;

  const timer = setTimeout(() => {
    updateStockPrices();
  }, 0);

  return () => clearTimeout(timer);
}, [enabled]);

useEffect(() => {
  if (!enabled) return;

  let stopped = false;
  let busy = false;
  const controller = new AbortController();

  async function refreshMarketStatus() {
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

      setStockMarketOpen(Boolean(data.isOpen));
      setStockNextOpen(data.nextOpen ?? null);
    } catch {
      if (!stopped) {
        setStockMarketOpen(false);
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

  document.addEventListener(
    "visibilitychange",
    refreshMarketStatus
  );

  return () => {
    stopped = true;
    controller.abort();
    window.clearInterval(timer);

    document.removeEventListener(
      "visibilitychange",
      refreshMarketStatus
    );
  };
}, [enabled]);

useEffect(() => {
  if (!enabled || !simulatorReady) return;

  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  const connect = () => {
    if (stopped) return;

    socket = new WebSocket("wss://tradenest-production.up.railway.app");

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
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
      reconnectTimer = setTimeout(connect, 5000);
    };
  };

  connect();

  return () => {
    stopped = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    socket?.close();
  };
}, [enabled, simulatorReady, setHistory]);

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

return {
  stockPrices,
  previousStockPrices,
  stockMarketOpen,
  stockNextOpen,
  updateStockPrices,
};

}