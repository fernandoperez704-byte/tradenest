"use client";

import {
  useEffect,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react";

type MarketMode =
  | "SPOT"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "STOCKS"
  | "GLOBAL_FUTURES";

type PriceMap<TSymbol extends string> =
  Partial<Record<TSymbol, number>>;

type DailyStatistics<TSymbol extends string> =
  Partial<Record<TSymbol, number | null>>;

type SimulatorPricesOptions<TSymbol extends string> = {
  marketMode: MarketMode;
  needsCryptoPricesInStocks: boolean;
  selectedCoin: TSymbol;
  selectedTimeframe: string;
  candlesReadyFor: string;

  futuresPositions: any[];

  spotPriceSnapshotRef: RefObject<{
    requestedAt: number;
    prices: PriceMap<TSymbol>;
  } | null>;

  setPrices: Dispatch<SetStateAction<PriceMap<TSymbol>>>;
  setPreviousPrices: Dispatch<SetStateAction<PriceMap<TSymbol>>>;

  setPriceChanges24h: Dispatch<
    SetStateAction<DailyStatistics<TSymbol>>
  >;

  setPriceHighs24h: Dispatch<
    SetStateAction<DailyStatistics<TSymbol>>
  >;

  setPriceLows24h: Dispatch<
    SetStateAction<DailyStatistics<TSymbol>>
  >;

  setNow: Dispatch<SetStateAction<Date | null>>;

  applyCoinbaseMarginSnapshot: (
    data: any[],
    receivedAt: number
  ) => void;

  processLegacyFuturesLiquidations: (
    updated: Record<TSymbol, number>
  ) => void;
};

export function useSimulatorPrices<TSymbol extends string>({
  marketMode,
  needsCryptoPricesInStocks,
  selectedCoin,
  selectedTimeframe,
  candlesReadyFor,
  futuresPositions,
  spotPriceSnapshotRef,
  setPrices,
  setPreviousPrices,
  setPriceChanges24h,
  setPriceHighs24h,
  setPriceLows24h,
  setNow,
  applyCoinbaseMarginSnapshot,
  processLegacyFuturesLiquidations,
}: SimulatorPricesOptions<TSymbol>) {

  type AssetSymbol = TSymbol;

const skipCryptoPrices =
  marketMode === "STOCKS" && !needsCryptoPricesInStocks;

async function updatePrices() {
  if (
    marketMode === "GLOBAL_FUTURES" ||
    skipCryptoPrices
  ) return;
  const spotRequestStartedAt = Date.now();
  try {
const priceUrl =
  marketMode === "COINBASE_FUTURES"
    ? "/api/futures-prices"
    : "/api/prices";

    const requestStartedAt = Date.now();
    const response = await fetch(priceUrl);
    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid price data");
    }

    if (priceUrl === "/api/futures-prices") {
      applyCoinbaseMarginSnapshot(data, requestStartedAt);
    }

    const changes24h = data.reduce(
      (
        acc: Partial<Record<AssetSymbol, number | null>>,
        item: any
      ) => {
        const symbol = item.symbol.replace(
          "USDT",
          ""
        ) as AssetSymbol;

        acc[symbol] =
          typeof item.change24h === "number" &&
          Number.isFinite(item.change24h)
            ? item.change24h
            : null;

        return acc;
      },
      {}
    );

    setPriceChanges24h(changes24h);

    const highs24h: Partial<Record<AssetSymbol, number | null>> = {};
    const lows24h: Partial<Record<AssetSymbol, number | null>> = {};

    data.forEach((item: any) => {
      const symbol = item.symbol.replace("USDT", "") as AssetSymbol;

      highs24h[symbol] =
        typeof item.high24h === "number" && Number.isFinite(item.high24h)
          ? item.high24h
          : null;

      lows24h[symbol] =
        typeof item.low24h === "number" && Number.isFinite(item.low24h)
          ? item.low24h
          : null;
    });

    setPriceHighs24h(highs24h);
    setPriceLows24h(lows24h);

    const realPrices = data.reduce(
      (
        acc: Partial<Record<AssetSymbol, number>>,
        item: any
      ) => {
        const symbol = item.symbol.replace(
          "USDT",
          ""
        ) as AssetSymbol;

        acc[symbol] = Number(item.price);

        return acc;
      },
      {}
    );



if (
  priceUrl === "/api/prices" &&
  (
    !spotPriceSnapshotRef.current ||
    spotRequestStartedAt >= spotPriceSnapshotRef.current.requestedAt
  )
) {
  spotPriceSnapshotRef.current = {
    requestedAt: spotRequestStartedAt,
    prices: realPrices,
  };
}

setPrices((prev) => {
  setPreviousPrices(prev);

  const updated = {
    ...prev,
    ...realPrices,
  } as Record<AssetSymbol, number>;



      processLegacyFuturesLiquidations(updated);

      return updated;
    });
  } catch (error) {
    console.error(
      "Price update failed:",
      error
    );
  }
}



const needsCoinbaseMarginData =
  marketMode === "COINBASE_FUTURES" ||
  futuresPositions.some(
    (position) => position.marketMode === "COINBASE_FUTURES"
  );

useEffect(() => {
  if (!needsCoinbaseMarginData) return;

  const controller = new AbortController();
  let refreshing = false;

  async function refreshCoinbaseMarginRates() {
    if (refreshing) return;
    refreshing = true;

    const receivedAt = Date.now();

    try {
      const response = await fetch("/api/futures-prices", {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Coinbase margin refresh failed");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid Coinbase margin data");
      }

      if (!controller.signal.aborted) {
        applyCoinbaseMarginSnapshot(data, receivedAt);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Coinbase margin refresh failed:", error);
      }
    } finally {
      refreshing = false;
    }
  }

  if (marketMode !== "COINBASE_FUTURES") {
    void refreshCoinbaseMarginRates();
  }

  const interval = setInterval(
    refreshCoinbaseMarginRates,
    60_000
  );

  return () => {
    clearInterval(interval);
    controller.abort();
  };
}, [needsCoinbaseMarginData, marketMode]);

  useEffect(() => {
    setNow(new Date());
    updatePrices();

const priceInterval =
  marketMode === "COINBASE_FUTURES" ||
  marketMode === "GLOBAL_FUTURES" ||
  skipCryptoPrices
    ? null
    : setInterval(updatePrices, 500);

    const clockInterval = setInterval(() => setNow(new Date()), 1000);

    return () => {
      if (priceInterval) clearInterval(priceInterval);
      clearInterval(clockInterval);
    };
  }, [
    marketMode,
    selectedCoin,
    selectedTimeframe,
    candlesReadyFor,
    skipCryptoPrices,
  ]);

  return { updatePrices };
}
