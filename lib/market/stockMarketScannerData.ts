import "server-only";

import type { Candle } from "@/lib/gabyMarketIntelligence";
import { STOCK_WATCHLIST } from "@/app/simulator/data/stockWatchlist";

import {
  analyzeStockDailyMarket,
  getCompletedStockSessionDates,
  getStockSessionDate,
  type StockDailyScanResult,
} from "./marketScanner";

const BATCH_SIZE = 10;
const MAX_PAGES = 3;
const BATCH_TIMEOUT_MS = 15_000;
const SCAN_TIMEOUT_MS = 90_000;

const SUPPORTED_SYMBOLS = new Set<string>(
  STOCK_WATCHLIST.map(asset => asset.symbol)
);

function alpacaHeaders() {
  const key = process.env.ALPACA_API_KEY;
  const secret = process.env.ALPACA_API_SECRET;

  if (!key || !secret) {
    throw new Error("Alpaca credentials unavailable.");
  }

  return {
    "APCA-API-KEY-ID": key,
    "APCA-API-SECRET-KEY": secret,
  };
}

function historyStartDate(now: number): string {
  const date = new Date(
    `${getStockSessionDate(now)}T00:00:00Z`
  );

  date.setUTCFullYear(date.getUTCFullYear() - 3);

  return date.toISOString().slice(0, 10);
}

export async function loadStockScannerCalendar(
  now: number
): Promise<string[]> {
  const end = new Date(
    `${getStockSessionDate(now)}T00:00:00Z`
  );

  end.setUTCDate(end.getUTCDate() + 14);

  const query = new URLSearchParams({
    start: historyStartDate(now),
    end: end.toISOString().slice(0, 10),
  });

  const response = await fetch(
    `https://paper-api.alpaca.markets/v2/calendar?${query}`,
    {
      headers: alpacaHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    }
  );

  if (!response.ok) {
    throw new Error("Stock market calendar unavailable.");
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Invalid stock market calendar.");
  }

  const dates = [...new Set<string>(
    data
      .map(item => item?.date)
      .filter((date): date is string =>
        typeof date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(date)
      )
  )].sort();

  if (getCompletedStockSessionDates(dates, now).length < 2) {
    throw new Error("Insufficient stock market calendar.");
  }

  return dates;
}

async function loadStockDailyBars(
  symbols: string[],
  latestCompletedDate: string,
  now: number,
  signal: AbortSignal
): Promise<Map<string, Candle[]>> {
  const query = new URLSearchParams({
    symbols: symbols.join(","),
    timeframe: "1Day",
    start: `${historyStartDate(now)}T00:00:00Z`,
    end: `${latestCompletedDate}T23:59:59Z`,
    limit: "10000",
    adjustment: "split",
    feed: "iex",
    sort: "desc",
  });

  const candles = new Map<string, Candle[]>(
    symbols.map(symbol => [symbol, []])
  );

  const seenTokens = new Set<string>();
  let pageToken: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    if (pageToken) {
      query.set("page_token", pageToken);
    }

    const response = await fetch(
      `https://data.alpaca.markets/v2/stocks/bars?${query}`,
      {
        headers: alpacaHeaders(),
        cache: "no-store",
        signal,
      }
    );

    if (!response.ok) {
      throw new Error("Stock historical bars unavailable.");
    }

    const data = await response.json();

    if (
      !data?.bars ||
      typeof data.bars !== "object" ||
      Array.isArray(data.bars)
    ) {
      throw new Error("Invalid stock historical bars.");
    }

    for (const symbol of symbols) {
      const bars = data.bars[symbol];

      if (bars == null) continue;

      if (!Array.isArray(bars)) {
        throw new Error("Invalid stock bar series.");
      }

      const target = candles.get(symbol)!;

      for (const bar of bars) {
        if (
          typeof bar?.t !== "string" ||
          !Number.isFinite(Date.parse(bar.t)) ||
          ![bar.o, bar.h, bar.l, bar.c, bar.v]
            .every(value =>
              typeof value === "number" &&
              Number.isFinite(value)
            )
        ) {
          continue;
        }

        target.push({
          time: String(Date.parse(bar.t)),
          open: bar.o,
          high: bar.h,
          low: bar.l,
          close: bar.c,
          volume: bar.v,
        });
      }
    }

    const nextToken = data.next_page_token;

    if (nextToken == null || nextToken === "") {
      return candles;
    }

    if (
      typeof nextToken !== "string" ||
      seenTokens.has(nextToken)
    ) {
      throw new Error("Invalid stock pagination token.");
    }

    seenTokens.add(nextToken);
    pageToken = nextToken;
  }

  throw new Error("Stock historical pagination limit reached.");
}

export async function loadStockDailyScan(
  requestedSymbols: string[],
  calendarDates: string[],
  now: number
): Promise<StockDailyScanResult[]> {
  const startedAt = Date.now();

  const deadline = AbortSignal.timeout(
    SCAN_TIMEOUT_MS
  );

  const symbols = [...new Set(requestedSymbols)]
    .filter(symbol => SUPPORTED_SYMBOLS.has(symbol));

  const completedDates = getCompletedStockSessionDates(
    calendarDates,
    now
  );

  const latestCompletedDate = completedDates.at(-1);

  if (!latestCompletedDate || completedDates.length < 2) {
    throw new Error("Stock market calendar unavailable.");
  }

  const results: StockDailyScanResult[] = [];

  for (
    let index = 0;
    index < symbols.length;
    index += BATCH_SIZE
  ) {
    if (deadline.aborted) break;

    const batch = symbols.slice(
      index,
      index + BATCH_SIZE
    );

    try {
      const signal = AbortSignal.any([
        deadline,
        AbortSignal.timeout(BATCH_TIMEOUT_MS),
      ]);

      const candles = await loadStockDailyBars(
        batch,
        latestCompletedDate,
        now,
        signal
      );

      for (const symbol of batch) {
        const history = candles.get(symbol) ?? [];

        results.push(
          history.length
            ? analyzeStockDailyMarket(
                symbol,
                history,
                calendarDates,
                now
              )
            : {
                symbol,
                available: false,
                reason: "Market data retrieval unavailable.",
              }
        );
      }
    } catch {
      for (const symbol of batch) {
        results.push({
          symbol,
          available: false,
          reason: "Market data retrieval unavailable.",
        });
      }
    }
  }

  console.log("[Stock Market Scanner Refresh]", {
    requestedAssets: symbols.length,
    processedAssets: results.length,
    analyzedAssets: results.filter(
      row => row.available
    ).length,
    elapsedMs: Date.now() - startedAt,
    deadlineReached: deadline.aborted,
  });

  return results;
}
