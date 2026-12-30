import "server-only";

import { setTimeout as delay } from "node:timers/promises";

import { getCoinbaseCandles } from "./coinbaseCandles";
import { COINBASE_SPOT_PRODUCT_IDS } from "./cryptoAssets";

import {
  analyzeSpotDailyMarket,
  type SpotDailyScanResult,
} from "./marketScanner";

const BATCH_SIZE = 2;
const BATCH_DELAY_MS = 1000;
const ASSET_TIMEOUT_MS = 12_000;
const SCAN_TIMEOUT_MS = 90_000;

export async function loadSpotDailyScan(
  requestedSymbols: string[],
  now: number
): Promise<SpotDailyScanResult[]> {
  const startedAt = Date.now();

  const deadline = AbortSignal.timeout(
    SCAN_TIMEOUT_MS
  );

  const symbols = [...new Set(requestedSymbols)].filter(
    symbol =>
      Object.prototype.hasOwnProperty.call(
        COINBASE_SPOT_PRODUCT_IDS,
        symbol
      )
  );

  const results: SpotDailyScanResult[] = [];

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

    const analyzed = await Promise.all(
      batch.map(async symbol => {
        try {
          const signal = AbortSignal.any([
            deadline,
            AbortSignal.timeout(ASSET_TIMEOUT_MS),
          ]);

          const candles = await getCoinbaseCandles(
            symbol,
            "1D",
            0,
            0,
            signal
          );

          return analyzeSpotDailyMarket(
            symbol,
            candles,
            now
          );
        } catch {
          return {
            symbol,
            available: false as const,
            reason: "Market data retrieval unavailable.",
          };
        }
      })
    );

    results.push(...analyzed);

    if (
      index + BATCH_SIZE < symbols.length &&
      !deadline.aborted
    ) {
      await delay(BATCH_DELAY_MS);
    }
  }

  console.log("[Market Scanner Refresh]", {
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