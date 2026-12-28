import { adminDb } from "@/lib/firebaseAdmin";

import {
  buildGabyAccountSnapshot,
} from "./gabyAccountContext";

import {
  calculatePracticePortfolioValuation,
  type ValuationMarket,
  type PortfolioQuotes,
} from "@/lib/market/practicePortfolioValuation";

import { GET as getSpotPrices } from "@/app/api/prices/route";
import { GET as getUSFuturesPrices } from "@/app/api/futures-prices/route";
import { GET as getGlobalPrices } from "@/app/api/global-futures-prices/route";
import { GET as getStockPrices } from "@/app/api/stock-prices/route";

function record(value: unknown): value is Record<string, unknown> {
  return !!value &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function positive(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0;
}

export async function loadGabyWebsiteAccountSnapshot(
  userId: string,
  raw: unknown
) {
  const browserSnapshot =
    raw && JSON.stringify(raw).length <= 100000
      ? buildGabyAccountSnapshot(raw)
      : null;

  if (browserSnapshot) {
    return {
      ...browserSnapshot,
      available: true,
      source: "SAVED_BROWSER_SESSION",
      savedAt: null,
      liveValuation: false,
      note:
        "Saved practice account state from this browser, not a live valuation. Null fields are unavailable, not zero.",
    };
  }

  const snapshot = await adminDb
    .collection("portfolios")
    .doc(userId)
    .get();

  const data = snapshot.data();
  const cloudSnapshot = buildGabyAccountSnapshot(data);

  if (!cloudSnapshot) {
    return {
      available: false,
      reason: "No saved practice account snapshot is available.",
    };
  }

  return {
    ...cloudSnapshot,
    available: true,
    source: "CLOUD_SPOT_SNAPSHOT",
    partial: true,
    liveValuation: false,
    savedAt:
      data?.updated?.toDate?.()?.toISOString() ?? null,
    note:
      "Partial cloud-saved Spot portfolio. Balance is from its last save. Other market positions and pending orders are unavailable.",
  };
}

type PriceBatch = {
  prices: Record<string, number>;
  timestamps: Record<string, number>;
  retrievedAt: string | null;
};

async function readPriceBatch(
  loader: () => Promise<Response>,
  symbols: Set<string>,
  priceField = "price",
  stripUsdt = false
): Promise<PriceBatch> {
  const prices: Record<string, number> = Object.create(null);
  const timestamps: Record<string, number> = Object.create(null);

  try {
    const response = await loader();

    if (!response.ok) {
      return { prices, timestamps, retrievedAt: null };
    }

    const data: unknown = await response.json();

    if (!Array.isArray(data)) {
      return { prices, timestamps, retrievedAt: null };
    }

    for (const item of data) {
      if (!record(item) || typeof item.symbol !== "string") {
        continue;
      }

      const symbol = stripUsdt
        ? item.symbol.replace(/USDT$/, "")
        : item.symbol;

      const price = item[priceField];

      if (!symbols.has(symbol) || !positive(price)) {
        continue;
      }

      prices[symbol] = price;

      if (
        positive(item.quoteTimestamp) &&
        Number.isFinite(
          new Date(item.quoteTimestamp).getTime()
        )
      ) {
        timestamps[symbol] = item.quoteTimestamp;
      }
    }

    return {
      prices,
      timestamps,
      retrievedAt: new Date().toISOString(),
    };
  } catch {
    return { prices, timestamps, retrievedAt: null };
  }
}

export async function loadGabyPortfolioValuation(
  account: unknown
) {
  if (!record(account) || account.available !== true) {
    return {
      available: false,
      reason: "Practice account snapshot unavailable.",
    };
  }

  const needed: Record<ValuationMarket, Set<string>> = {
    SPOT: new Set(),
    STOCKS: new Set(),
    FUTURES: new Set(),
    COINBASE_FUTURES: new Set(),
    GLOBAL_FUTURES: new Set(),
  };

  function addHoldings(
    market: "SPOT" | "STOCKS",
    holdings: unknown
  ) {
    if (!record(holdings)) return;

    for (const [symbol, quantity] of Object.entries(holdings)) {
      if (positive(quantity)) needed[market].add(symbol);
    }
  }

  addHoldings("SPOT", account.positions);
  addHoldings("STOCKS", account.stockPositions);

  if (Array.isArray(account.futuresPositions)) {
    for (const position of account.futuresPositions) {
      if (!record(position)) continue;

      const mode = position.marketMode ?? "FUTURES";

      if (
        mode !== "FUTURES" &&
        mode !== "COINBASE_FUTURES" &&
        mode !== "GLOBAL_FUTURES"
      ) {
        continue;
      }

      const symbol = mode === "GLOBAL_FUTURES"
        ? position.symbol
        : position.coin;

      if (typeof symbol === "string") {
        needed[mode].add(symbol);
      }
    }
  }

  const batches: Partial<
    Record<ValuationMarket, PriceBatch>
  > = {};

  const tasks: Promise<void>[] = [];

  const spotSymbols = new Set([
    ...needed.SPOT,
    ...needed.FUTURES,
  ]);

  // Spot and legacy futures share one reference-price request.
  if (spotSymbols.size > 0) {
    tasks.push(
      readPriceBatch(
        () => getSpotPrices(
          new Request(
            "https://www.tradenestxacademy.com/api/prices"
          )
        ),
        spotSymbols,
        "price",
        true
      ).then(batch => {
        batches.SPOT = batch;
        batches.FUTURES = batch;
      })
    );
  }

  if (needed.COINBASE_FUTURES.size > 0) {
    tasks.push(
      readPriceBatch(
        getUSFuturesPrices,
        needed.COINBASE_FUTURES,
        "price",
        true
      ).then(batch => {
        batches.COINBASE_FUTURES = batch;
      })
    );
  }

  if (needed.GLOBAL_FUTURES.size > 0) {
    tasks.push(
      readPriceBatch(
        getGlobalPrices,
        needed.GLOBAL_FUTURES,
        "markPrice"
      ).then(batch => {
        batches.GLOBAL_FUTURES = batch;
      })
    );
  }

  if (needed.STOCKS.size > 0) {
    tasks.push(
      readPriceBatch(
        getStockPrices,
        needed.STOCKS
      ).then(batch => {
        batches.STOCKS = batch;
      })
    );
  }

  await Promise.all(tasks);

  const quotes: PortfolioQuotes = {};

  for (const market of Object.keys(batches) as ValuationMarket[]) {
    quotes[market] = batches[market]?.prices;
  }

  const result = calculatePracticePortfolioValuation(
    account,
    quotes
  );

  if (!result.available) return result;

  return {
    ...result,
    accountSource: account.source,
    accountSavedAt: account.savedAt,
    valuationBasis: "LATEST_AVAILABLE_REFERENCE_PRICES",

    positions: result.positions.map(position => ({
      ...position,

      quoteCurrency:
        position.marketMode === "GLOBAL_FUTURES"
          ? "USDC"
          : "USD",

      priceBasis:
        position.marketMode === "GLOBAL_FUTURES"
          ? "MARK_PRICE"
          : position.marketMode === "FUTURES"
          ? "SPOT_REFERENCE_PRICE"
          : "LATEST_AVAILABLE_MARKET_PRICE",

      retrievedAt:
        batches[position.marketMode]?.retrievedAt ?? null,

      quoteTimestamp:
        batches[position.marketMode]?.timestamps[
          position.symbol
        ] ?? null,
    })),

    note:
      "Calculated from the supplied practice account snapshot and latest available reference prices. Retrieval time is not necessarily quote time. Prices may be delayed or from a closed market. This is not an executable closing quote. Gross figures exclude estimated exit fees. Null values are unavailable, not zero.",
  };
}