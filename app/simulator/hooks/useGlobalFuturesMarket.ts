"use client";

import { useEffect, useState } from "react";

import {
  getGlobalFuturesProductId,
  isGlobalFuturesSymbol,
  type GlobalFuturesSymbol,
} from "@/lib/market/globalFuturesAssets";

import type {
  GlobalFuturesQuotedMarket,
} from "@/lib/market/globalFuturesOrderPreview";

export type GlobalFuturesMarketQuote =
  GlobalFuturesQuotedMarket & {
    symbol: GlobalFuturesSymbol;
    quoteCurrency: "USDC";
    price: number | null;
    priceChange: number | null;
    high24h: number | null;
    low24h: number | null;
    volume24h: number | null;
    currentFunding: number | null;
    funding8h: number | null;
    maxLiquidationFeeRate: number | null;
  };

type PriceMap = Partial<
  Record<GlobalFuturesSymbol, number>
>;

type StatisticMap = Partial<
  Record<GlobalFuturesSymbol, number | null>
>;

type MarketSnapshot = {
  receivedAt: number;

  quotes: Partial<
    Record<GlobalFuturesSymbol, GlobalFuturesMarketQuote>
  >;

  prices: PriceMap;
  previousPrices: PriceMap;

  priceChanges24h: StatisticMap;
  priceHighs24h: StatisticMap;
  priceLows24h: StatisticMap;
};

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null;
}

function positiveOrNull(value: unknown): number | null {
  const number = numberOrNull(value);

  return number !== null && number > 0
    ? number
    : null;
}

function normalizeQuote(
  value: unknown
): GlobalFuturesMarketQuote | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const item = value as Record<string, unknown>;

  if (
    typeof item.symbol !== "string" ||
    !isGlobalFuturesSymbol(item.symbol) ||
    typeof item.instrumentName !== "string" ||
    getGlobalFuturesProductId(item.symbol) !==
      item.instrumentName ||
    typeof item.contractSymbol !== "string" ||
    item.contractSymbol !== item.instrumentName.split("_")[0] ||
    item.quoteCurrency !== "USDC"
  ) {
    return null;
  }

  return {
    symbol: item.symbol,
    instrumentName: item.instrumentName,
    contractSymbol: item.contractSymbol,
    quoteCurrency: "USDC",

    price: positiveOrNull(item.price),
    markPrice: positiveOrNull(item.markPrice),
    bid: positiveOrNull(item.bid),
    ask: positiveOrNull(item.ask),

    priceChange: numberOrNull(item.priceChange),
    high24h: positiveOrNull(item.high24h),
    low24h: positiveOrNull(item.low24h),
    volume24h: numberOrNull(item.volume24h),

    minimumQuantity: positiveOrNull(item.minimumQuantity),
    contractSize: positiveOrNull(item.contractSize),

    tickSize: positiveOrNull(item.tickSize),
    tickSizeSteps: Array.isArray(item.tickSizeSteps)
      ? item.tickSizeSteps
      : [],

    maxLeverage: positiveOrNull(item.maxLeverage),

    makerFeeRate: numberOrNull(item.makerFeeRate),
    takerFeeRate: numberOrNull(item.takerFeeRate),

    maxLiquidationFeeRate:
      numberOrNull(item.maxLiquidationFeeRate),

    currentFunding: numberOrNull(item.currentFunding),
    funding8h: numberOrNull(item.funding8h),

    quoteTimestamp: positiveOrNull(item.quoteTimestamp),
  };
}

export function useGlobalFuturesMarket(enabled: boolean) {
  const [snapshot, setSnapshot] =
    useState<MarketSnapshot | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || process.env.NODE_ENV !== "development") {
      setSnapshot(null);
      setError(null);
      return;
    }

    const controller = new AbortController();

    let timer: ReturnType<typeof setTimeout> | undefined;

    async function refresh() {
      try {
        const response = await fetch(
          "/api/global-futures-prices",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Global Futures prices unavailable.");
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid Global Futures price data.");
        }

        const quotes: MarketSnapshot["quotes"] = {};

        const prices: PriceMap = {};
        const priceChanges24h: StatisticMap = {};
        const priceHighs24h: StatisticMap = {};
        const priceLows24h: StatisticMap = {};

        for (const item of data) {
          const quote = normalizeQuote(item);

          if (!quote) continue;

          quotes[quote.symbol] = quote;

          if (quote.price !== null) {
            prices[quote.symbol] = quote.price;
          }

          priceChanges24h[quote.symbol] = quote.priceChange;
          priceHighs24h[quote.symbol] = quote.high24h;
          priceLows24h[quote.symbol] = quote.low24h;
        }

        if (Object.keys(quotes).length === 0) {
          throw new Error("No verified Global Futures quotes.");
        }

        if (controller.signal.aborted) return;

        setSnapshot((previous) => ({
          receivedAt: Date.now(),
          quotes,
          prices,
          previousPrices: previous?.prices ?? {},
          priceChanges24h,
          priceHighs24h,
          priceLows24h,
        }));

        setError(null);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Global Futures market data unavailable."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          timer = setTimeout(refresh, 2000);
        }
      }
    }

    void refresh();

    return () => {
      controller.abort();

      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [enabled]);

  return {
    snapshot,
    error,
    loading: enabled && snapshot === null && error === null,
  };
}