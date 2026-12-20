import "server-only";

import { getCoinbaseCandles } from "@/lib/market/coinbaseCandles";
import { getMarketIntelligence } from "@/lib/gabyMarketIntelligence";

import type {
  BitcoinMarketSnapshot,
} from "./validateDailyMarketBrief";

export async function getBitcoinMarketSnapshot():
  Promise<BitcoinMarketSnapshot | null> {
  try {
    const candles = await getCoinbaseCandles(
      "BTC",
      "1D"
    );

    if (candles.length < 99) {
      return null;
    }

    const latestCandle =
      candles[candles.length - 1];

    const price = latestCandle.close;

    if (!Number.isFinite(price) || price <= 0) {
      return null;
    }

    const intelligence =
      getMarketIntelligence(candles);

    return {
      capturedAt: new Date().toISOString(),

      price,

      direction: intelligence.direction,

      structure: intelligence.structure,

      nearestSupport: intelligence.nearestSupport
        ? {
            low: intelligence.nearestSupport.low,
            high: intelligence.nearestSupport.high,
          }
        : null,

      nearestResistance: intelligence.nearestResistance
        ? {
            low: intelligence.nearestResistance.low,
            high: intelligence.nearestResistance.high,
          }
        : null,
    };
  } catch (error) {
    console.error(
      "Bitcoin market snapshot failed:",
      error
    );

    return null;
  }
}