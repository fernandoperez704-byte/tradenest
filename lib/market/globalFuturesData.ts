import "server-only";
import { getGlobalFuturesSymbol } from "./globalFuturesAssets";

export const BASE_URL = "https://drb.coinbase.com/api/v2/public";

type MarketRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is MarketRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function numberOrNull(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null;
}

export function positiveOrNull(value: unknown): number | null {
  const number = numberOrNull(value);
  return number !== null && number > 0
    ? number
    : null;
}

async function fetchMarketRecords(
  method: string,
  parameters: string
): Promise<MarketRecord[]> {
  const response = await fetch(
    `${BASE_URL}/${method}?${parameters}`,
    {
      cache: "no-store",
      headers: {
        "User-Agent": "TradeNestX",
      },
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Global Futures ${method} failed: ${response.status}`
    );
  }

  const body = await response.json();

  if (body.error || !Array.isArray(body.result)) {
    throw new Error(`Invalid Global Futures ${method} response`);
  }

  return body.result.filter(isRecord);
}

function cachedLoader<T>(
  load: () => Promise<T>,
  ttl: number
) {
  let cached: {
    value: T;
    expiresAt: number;
  } | null = null;

  let pending: Promise<T> | null = null;

  return async function (): Promise<T> {
    if (cached && Date.now() < cached.expiresAt) {
      return cached.value;
    }

    if (pending) return pending;

    pending = load()
      .then((value) => {
        cached = {
          value,
          expiresAt: Date.now() + ttl,
        };

        return value;
      })
      .finally(() => {
        pending = null;
      });

    return pending;
  };
}

export const getInstruments = cachedLoader(async () => {
  const instruments = await fetchMarketRecords(
    "get_instruments",
    "currency=USDC&kind=future&expired=false"
  );

  return instruments.filter(
    (instrument) =>
      instrument.is_active === true &&
      instrument.settlement_period === "perpetual" &&
      instrument.settlement_currency === "USDC" &&
      instrument.underlying_type === "crypto" &&
      instrument.instrument_type === "linear" &&
      getGlobalFuturesSymbol(instrument.instrument_name) !== null &&
      typeof instrument.instrument_name === "string" &&
      typeof instrument.base_currency === "string"
  );
}, 300000);

export const getMarketSummary = cachedLoader(
  () =>
    fetchMarketRecords(
      "get_book_summary_by_currency",
      "currency=USDC&kind=future"
    ),
  2000
);

