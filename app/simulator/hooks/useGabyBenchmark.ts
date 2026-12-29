"use client";

import { useEffect, useState } from "react";
const STARTING_BALANCE = 10_000;
const STRATEGY_VERSION = "v3";

type BenchmarkTrade = {
  id: string;
  strategyVersion?: string;
  status?: string;
  side?: "LONG" | "SHORT";
  symbol?: string;
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  lastScanPrice?: number;
  lastPriceUpdate?: {
    toDate: () => Date;
  };
  netPnl?: number;
  openedAt?: string;
  closedAt?: string;
};

export function useGabyBenchmark() {
  const [trades, setTrades] = useState<BenchmarkTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

const [autoTradeStatus, setAutoTradeStatus] = useState<{
  lastCheck: Date | null;
  lastDecision: string | null;
  lastReason: string | null;
}>({
  lastCheck: null,
  lastDecision: null,
  lastReason: null,
});

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    let accessDenied = false;
    let lastAttempt = 0;

    const controller = new AbortController();

    function parseDate(value: unknown): Date | null {
      if (typeof value !== "string") return null;

      const date = new Date(value);

      return Number.isFinite(date.getTime())
        ? date
        : null;
    }

    async function refresh() {
      if (
        disposed ||
        inFlight ||
        accessDenied ||
        document.visibilityState !== "visible" ||
        Date.now() - lastAttempt < 60_000
      ) {
        return;
      }

      lastAttempt = Date.now();
      inFlight = true;

      try {
        const response = await fetch(
          "/api/admin/auto-trade",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (disposed) return;

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          accessDenied = true;
          setTrades([]);
          setAutoTradeStatus({
            lastCheck: null,
            lastDecision: null,
            lastReason: null,
          });
          setError("Access denied.");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load benchmark data.");
        }

        const data = await response.json();

        if (disposed) return;

        if (!Array.isArray(data.trades)) {
          throw new Error("Invalid benchmark response.");
        }

        const records: BenchmarkTrade[] = data.trades.map(
          (trade: Omit<BenchmarkTrade, "lastPriceUpdate"> & {
            lastPriceUpdate?: string | null;
          }) => {
            const date = parseDate(trade.lastPriceUpdate);

            return {
              ...trade,
              lastPriceUpdate: date
                ? { toDate: () => date }
                : undefined,
            };
          }
        );

        records.sort((a, b) =>
          (b.openedAt ?? "").localeCompare(a.openedAt ?? "")
        );

        setTrades(records);

        setAutoTradeStatus({
          lastCheck: parseDate(data.autoTradeStatus?.lastCheck),
          lastDecision: data.autoTradeStatus?.lastDecision ?? null,
          lastReason: data.autoTradeStatus?.lastReason ?? null,
        });

        setError(null);
      } catch {
        if (!disposed) {
          setError("Unable to load benchmark data.");
        }
      } finally {
        inFlight = false;

        if (!disposed) {
          setLoading(false);
        }
      }
    }

    void refresh();

    const timer = window.setInterval(refresh, 60_000);

    document.addEventListener(
      "visibilitychange",
      refresh
    );

    return () => {
      disposed = true;
      controller.abort();
      window.clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",
        refresh
      );
    };
  }, []);

  const closedTrades = trades.filter(
    (trade) =>
      trade.status === "CLOSED" &&
      trade.strategyVersion === STRATEGY_VERSION
  );

  const openTrade =
    trades.find((trade) => trade.status === "OPEN") ?? null;

const lastTrade =
  closedTrades[0] ?? null;

  const netPnl = closedTrades.reduce(
    (total, trade) => total + (Number(trade.netPnl) || 0),
    0
  );

  const wins = closedTrades.filter(
    (trade) => (Number(trade.netPnl) || 0) > 0
  ).length;

  const losses = closedTrades.filter(
    (trade) => (Number(trade.netPnl) || 0) < 0
  ).length;

  const currentBalance = STARTING_BALANCE + netPnl;

  const returnPercent =
    ((currentBalance - STARTING_BALANCE) / STARTING_BALANCE) * 100;

  const winRate = closedTrades.length
    ? (wins / closedTrades.length) * 100
    : 0;

  return {
    loading,
    error,
    strategyVersion: STRATEGY_VERSION,

    startingBalance: STARTING_BALANCE,
    currentBalance,
    netPnl,
    returnPercent,

    totalTrades: closedTrades.length,
    wins,
    losses,
    winRate,

    openTrade,
lastTrade,
autoTradeStatus,

  };
}