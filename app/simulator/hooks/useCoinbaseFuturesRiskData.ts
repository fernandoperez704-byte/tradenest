"use client";

import { useEffect, useState } from "react";

import {
  COINBASE_FUTURES_PRODUCT_IDS,
  isValidCoinbaseFuturesMarginRates,
  type CoinbaseFuturesMarginRates,
} from "../data/coinbaseFutures";

import {
  createCoinbaseFuturesOrderBook,
} from "../data/coinbaseFuturesOrderBook";

import {
  subscribeToCoinbaseMarket,
} from "@/lib/market/coinbaseWebSocket";

import type { AssetSymbol } from "../types/simulator";

export function useCoinbaseFuturesRiskData() {

const [coinbaseLiveRiskQuotes, setCoinbaseLiveRiskQuotes] =
  useState<Partial<Record<AssetSymbol, {
    price: number | null;
    receivedAt: number;
  }>>>({});

const [coinbaseMarginSnapshot, setCoinbaseMarginSnapshot] =
  useState<{
    receivedAt: number;
    rates: Partial<Record<AssetSymbol, CoinbaseFuturesMarginRates>>;
    referencePrices: Partial<Record<AssetSymbol, number>>;
  } | null>(null);

function applyCoinbaseMarginSnapshot(
  data: any[],
  receivedAt: number
) {
  const rates: Partial<
    Record<AssetSymbol, CoinbaseFuturesMarginRates>
  > = {};

  const referencePrices: Partial<Record<AssetSymbol, number>> = {};

  for (const item of data) {
    if (typeof item?.symbol !== "string") continue;

    const symbol = item.symbol.replace(
      /USDT$/,
      ""
    ) as AssetSymbol;

    if (
      Object.prototype.hasOwnProperty.call(
        COINBASE_FUTURES_PRODUCT_IDS,
        symbol
      ) &&
      isValidCoinbaseFuturesMarginRates(item.marginRates)
    ) {
      rates[symbol] = item.marginRates;

      if (
        typeof item.price === "number" &&
        Number.isFinite(item.price) &&
        item.price > 0
      ) {
        referencePrices[symbol] = item.price;
      }
    }
  }

  setCoinbaseMarginSnapshot((previous) =>
    previous && previous.receivedAt > receivedAt
      ? previous
      : { receivedAt, rates, referencePrices }
  );
}

function publishCoinbaseFuturesRiskBook(
  symbol: AssetSymbol,
  book: {
    bestBid: number | null;
    bestAsk: number | null;
    mid: number | null;
  }
) {
  const receivedAt = Date.now();

  const valid =
    book.bestBid !== null &&
    book.bestAsk !== null &&
    book.mid !== null &&
    Number.isFinite(book.bestBid) &&
    Number.isFinite(book.bestAsk) &&
    Number.isFinite(book.mid) &&
    book.bestBid > 0 &&
    book.bestAsk > 0 &&
    book.bestBid <= book.bestAsk &&
    book.mid > 0;

  setCoinbaseLiveRiskQuotes((previous) => ({
    ...previous,
    [symbol]: {
      price: valid ? book.mid : null,
      receivedAt,
    },
  }));
}

function getCoinbaseFuturesRiskQuote(
  symbol: AssetSymbol,
  notBefore?: number
) {
  const checkedAt = Date.now();

  const live = coinbaseLiveRiskQuotes[symbol];

  function validObservation(
    receivedAt: number,
    maximumAge: number
  ) {
    return (
      Number.isFinite(receivedAt) &&
      receivedAt <= checkedAt &&
      checkedAt - receivedAt <= maximumAge &&
      (
        typeof notBefore !== "number" ||
        !Number.isFinite(notBefore) ||
        receivedAt >= notBefore
      )
    );
  }

  if (
    live &&
    typeof live.price === "number" &&
    Number.isFinite(live.price) &&
    live.price > 0 &&
    validObservation(live.receivedAt, 5_000)
  ) {
    return {
      price: live.price,
      receivedAt: live.receivedAt,
      source: "LIVE" as const,
    };
  }

  if (
    !coinbaseMarginSnapshot ||
    !validObservation(
      coinbaseMarginSnapshot.receivedAt,
      120_000
    )
  ) {
    return null;
  }

  // Do not regress from a newer live observation
  // to an older reference-price snapshot.

  if (
    live &&
    live.receivedAt >
      coinbaseMarginSnapshot.receivedAt
  ) {
    return null;
  }

  const referencePrice =
    coinbaseMarginSnapshot.referencePrices[symbol];

  if (
    typeof referencePrice !== "number" ||
    !Number.isFinite(referencePrice) ||
    referencePrice <= 0
  ) {
    return null;
  }

  return {
    price: referencePrice,
    receivedAt: coinbaseMarginSnapshot.receivedAt,
    source: "SNAPSHOT" as const,
  };
}

function getFreshCoinbaseMarginRates(symbol: AssetSymbol) {
  if (
    !coinbaseMarginSnapshot ||
    Date.now() - coinbaseMarginSnapshot.receivedAt > 120_000
  ) {
    return null;
  }

  return coinbaseMarginSnapshot.rates[symbol] ?? null;
}

  return {
  coinbaseLiveRiskQuotes,
  coinbaseMarginSnapshot,
  applyCoinbaseMarginSnapshot,
  publishCoinbaseFuturesRiskBook,
  getCoinbaseFuturesRiskQuote,
  getFreshCoinbaseMarginRates,
  };
}

type BackgroundRiskOptions = {
  marketMode:
    | "SPOT"
    | "STOCKS"
    | "FUTURES"
    | "COINBASE_FUTURES"
    | "GLOBAL_FUTURES";

  selectedCoin: AssetSymbol;
  futuresPositions: any[];
  simulatorReady: boolean;
  user: { id: string } | null | undefined;

  publishCoinbaseFuturesRiskBook: (
    symbol: AssetSymbol,
    book: {
      bestBid: number | null;
      bestAsk: number | null;
      mid: number | null;
    }
  ) => void;
};

export function useCoinbaseFuturesBackgroundRisk({
  marketMode,
  selectedCoin,
  futuresPositions,
  simulatorReady,
  user,
  publishCoinbaseFuturesRiskBook,
}: BackgroundRiskOptions) {

const activeCoinbaseChartProduct =
  marketMode === "COINBASE_FUTURES"
    ? COINBASE_FUTURES_PRODUCT_IDS[
        selectedCoin as keyof typeof COINBASE_FUTURES_PRODUCT_IDS
      ]
    : undefined;

const coinbaseBackgroundRiskKey = Array.from(
  new Set<AssetSymbol>(
    futuresPositions
      .filter(
        (position) =>
          position.marketMode === "COINBASE_FUTURES"
      )
      .map(
        (position) => position.coin as AssetSymbol
      )
  )
)
  .filter((coin) => {
    const productId =
      COINBASE_FUTURES_PRODUCT_IDS[
        coin as keyof typeof COINBASE_FUTURES_PRODUCT_IDS
      ];

    return (
      Boolean(productId) &&
      productId !== activeCoinbaseChartProduct
    );
  })
  .sort()
  .join("|");

useEffect(() => {
  if (
    !simulatorReady ||
    !user ||
    !coinbaseBackgroundRiskKey
  ) {
    return;
  }

  let active = true;

  const cleanup: (() => void)[] = [];

  const coins =
    coinbaseBackgroundRiskKey.split("|") as AssetSymbol[];

  const products = new Map<string, AssetSymbol[]>();

  for (const coin of coins) {
    const productId =
      COINBASE_FUTURES_PRODUCT_IDS[
        coin as keyof typeof COINBASE_FUTURES_PRODUCT_IDS
      ];

    if (!productId) continue;

    const existing = products.get(productId) ?? [];

    products.set(productId, [...existing, coin]);
  }

  for (const [productId, symbols] of products) {
    let orderBook = createCoinbaseFuturesOrderBook();
    let snapshotReceived = false;

    try {
      const unsubscribe = subscribeToCoinbaseMarket(
        productId,
        "level2",
        (message) => {
          if (
            !active ||
            message.channel !== "l2_data"
          ) {
            return;
          }

          let updates: any[] = [];
          let touched = false;

          for (const event of message.events ?? []) {
            if (event.product_id !== productId) {
              continue;
            }

            if (event.type === "snapshot") {
              orderBook = createCoinbaseFuturesOrderBook();
              snapshotReceived = true;
              updates = [];
              touched = true;
            }

            if (
              snapshotReceived &&
              (
                event.type === "snapshot" ||
                event.type === "update"
              ) &&
              Array.isArray(event.updates)
            ) {
              updates.push(...event.updates);
              touched = true;
            }
          }

          if (!snapshotReceived || !touched) return;

          const book = orderBook.applyUpdates(updates);

          for (const symbol of symbols) {
            publishCoinbaseFuturesRiskBook(symbol, book);
          }
        }
      );

      cleanup.push(() => unsubscribe());
    } catch (error) {
      console.error(
        "US Futures background subscription failed:",
        productId,
        error
      );
    }
  }

  return () => {
    active = false;

    for (const unsubscribe of cleanup) {
      unsubscribe();
    }
  };
}, [
  coinbaseBackgroundRiskKey,
  simulatorReady,
  user?.id,
]);
}
