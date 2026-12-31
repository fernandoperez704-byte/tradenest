import "server-only";

import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/firebaseAdmin";
import { STOCK_WATCHLIST } from "@/app/simulator/data/stockWatchlist";

import {
  getStockSessionDate,
  getCompletedStockSessionDates,
  type StockDailyScanResult,
} from "./marketScanner";

import {
  loadStockScannerCalendar,
  loadStockDailyScan,
} from "./stockMarketScannerData";

const DAY_MS = 86_400_000;
const RETRY_MS = 30 * 60_000;
const LEASE_MS = 5 * 60_000;
const MEMORY_TTL_MS = 30_000;

const symbols: string[] = STOCK_WATCHLIST.map(
  asset => asset.symbol
);

type Snapshot = {
  marketMode: "STOCKS";
  timeframe: "1D";
  sessionDate: string;
  sessionValidUntil: number;
  dayStart: number;
  generatedAt: number;
  expiresAt: number;
  totalAssets: number;
  analyzedAssets: number;
  rows: StockDailyScanResult[];
};

type ScanResponse = {
  status: "READY" | "PARTIAL" | "REFRESHING" | "DISABLED";
  snapshot: Snapshot | null;
};

let memoryCache: {
  response: ScanResponse;
  expiresAt: number;
} | null = null;

let inFlight: Promise<ScanResponse> | null = null;

function getRef() {
  return adminDb
    .collection("marketScanner")
    .doc("stocks-daily-v1");
}

function getSnapshot(value: unknown): Snapshot | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const snapshot = value as Snapshot;

  if (
    snapshot.marketMode !== "STOCKS" ||
    snapshot.timeframe !== "1D" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(snapshot.sessionDate) ||
    !Number.isFinite(snapshot.sessionValidUntil) ||
    !Number.isFinite(snapshot.expiresAt) ||
    snapshot.totalAssets !== symbols.length ||
    !Array.isArray(snapshot.rows) ||
    snapshot.rows.length !== symbols.length ||
    !symbols.every(symbol =>
      snapshot.rows.some(row => row.symbol === symbol)
    )
  ) {
    return null;
  }

  return snapshot;
}

function isCurrent(
  snapshot: Snapshot | null,
  now: number
): snapshot is Snapshot {
  return Boolean(
    snapshot &&
    snapshot.sessionValidUntil > now &&
    snapshot.sessionDate < getStockSessionDate(now)
  );
}

function shouldRetry(row: StockDailyScanResult) {
  return (
    !row.available &&
    row.reason !== "Insufficient candle history."
  );
}

function asResponse(snapshot: Snapshot): ScanResponse {
  return {
    status:
      snapshot.analyzedAssets === snapshot.totalAssets
        ? "READY"
        : "PARTIAL",
    snapshot,
  };
}

function getSessionValidUntil(
  calendarDates: string[],
  latestDate: string
): number {
  const nextSession = calendarDates
    .filter(date => date > latestDate)
    .sort()[0];

  if (!nextSession) {
    throw new Error("Next stock trading session unavailable.");
  }

  const followingDay =
    Date.parse(`${nextSession}T00:00:00Z`) + DAY_MS;

  const expectedDate = new Date(followingDay)
    .toISOString()
    .slice(0, 10);

  // New York midnight: UTC-4 or UTC-5.
  for (const hours of [4, 5]) {
    const candidate =
      followingDay + hours * 3_600_000;

    if (
      getStockSessionDate(candidate) === expectedDate &&
      getStockSessionDate(candidate - 1) !== expectedDate
    ) {
      return candidate;
    }
  }

  throw new Error("Stock session expiration unavailable.");
}

async function refreshSharedScan(): Promise<ScanResponse> {
  const now = Date.now();
  const ref = getRef();

  const existing = await ref.get();
  const cached = getSnapshot(existing.data()?.snapshot);

  if (isCurrent(cached, now) && cached.expiresAt > now) {
    return asResponse(cached);
  }

  const token = randomUUID();

  const reservation = await adminDb.runTransaction(
    async transaction => {
      const doc = await transaction.get(ref);
      const data = doc.data();
      const currentTime = Date.now();

      const snapshot = getSnapshot(data?.snapshot);

      const current = isCurrent(snapshot, currentTime)
        ? snapshot
        : null;

      if (current && current.expiresAt > currentTime) {
        return {
          reserved: false,
          response: asResponse(current),
          previous: null,
        };
      }

      if (Number(data?.leaseUntil) > currentTime) {
        return {
          reserved: false,
          response: {
            status: "REFRESHING",
            snapshot: current,
          } as ScanResponse,
          previous: null,
        };
      }

      if (Number(data?.retryAfter) > currentTime) {
        if (current) {
          return {
            reserved: false,
            response: asResponse(current),
            previous: null,
          };
        }

        throw new Error("Stock scanner refresh temporarily unavailable.");
      }

      transaction.set(
        ref,
        {
          leaseToken: token,
          leaseUntil: currentTime + LEASE_MS,
        },
        { merge: true }
      );

      return {
        reserved: true,
        response: null,
        previous: current,
      };
    }
  );

  if (!reservation.reserved) {
    return reservation.response!;
  }

  try {
    const calendarDates =
      await loadStockScannerCalendar(now);

    const completedDates =
      getCompletedStockSessionDates(calendarDates, now);

    const sessionDate = completedDates.at(-1);

    if (!sessionDate || completedDates.length < 2) {
      throw new Error("Completed stock sessions unavailable.");
    }

    const sessionValidUntil = getSessionValidUntil(
      calendarDates,
      sessionDate
    );

    const available = new Map<
      string,
      StockDailyScanResult
    >();

    if (
      reservation.previous?.sessionDate === sessionDate
    ) {
      for (const row of reservation.previous.rows) {
        if (!shouldRetry(row)) {
          available.set(row.symbol, row);
        }
      }
    }

    const missing = symbols.filter(
      symbol => !available.has(symbol)
    );

    if (missing.length) {
      const loaded = await loadStockDailyScan(
        missing,
        calendarDates,
        now
      );

      for (const row of loaded) {
        if (missing.includes(row.symbol)) {
          available.set(row.symbol, row);
        }
      }
    }

    const rows: StockDailyScanResult[] = symbols.map(
      symbol =>
        available.get(symbol) ?? {
          symbol,
          available: false,
          reason: "Market data temporarily unavailable.",
        }
    );

    const generatedAt = Date.now();

    if (sessionValidUntil <= generatedAt) {
      throw new Error("Stock scanner session expired during refresh.");
    }

    const snapshot: Snapshot = {
      marketMode: "STOCKS",
      timeframe: "1D",
      sessionDate,
      sessionValidUntil,

      dayStart:
        Date.parse(`${sessionDate}T00:00:00Z`) + DAY_MS,

      generatedAt,

      expiresAt:
        rows.every(row => !shouldRetry(row))
          ? sessionValidUntil
          : Math.min(
              sessionValidUntil,
              generatedAt + RETRY_MS
            ),

      totalAssets: symbols.length,
      analyzedAssets: rows.filter(
        row => row.available
      ).length,

      rows,
    };

    const saved = await adminDb.runTransaction(
      async transaction => {
        const doc = await transaction.get(ref);

        if (
          doc.data()?.leaseToken !== token ||
          Number(doc.data()?.leaseUntil) <= Date.now()
        ) {
          return false;
        }

        transaction.set(
          ref,
          {
            snapshot: JSON.parse(JSON.stringify(snapshot)),
            leaseToken: null,
            leaseUntil: 0,
            retryAfter: 0,
          },
          { merge: true }
        );

        return true;
      }
    );

    if (!saved) {
      return {
        status: "REFRESHING",
        snapshot: null,
      };
    }

    return asResponse(snapshot);
  } catch (error) {
    await adminDb.runTransaction(async transaction => {
      const doc = await transaction.get(ref);

      if (doc.data()?.leaseToken !== token) {
        return;
      }

      transaction.set(
        ref,
        {
          leaseToken: null,
          leaseUntil: 0,
          retryAfter: Date.now() + RETRY_MS,
        },
        { merge: true }
      );
    });

    console.error("[Stock Market Scanner] Refresh failed.");

    throw error;
  }
}

export async function readGabyStockDailyScan() {
  if (process.env.MARKET_SCANNER_ENABLED !== "true") {
    return {
      available: false,
      reason: "Market scanner is disabled.",
    };
  }

  const now = Date.now();

  let snapshot =
    memoryCache && memoryCache.expiresAt > now
      ? memoryCache.response.snapshot
      : null;

  if (!isCurrent(snapshot, now)) {
    const doc = await getRef().get();
    snapshot = getSnapshot(doc.data()?.snapshot);
  }

  if (!isCurrent(snapshot, now)) {
    return {
      available: false,
      marketMode: "STOCKS",
      reason: "No current completed stock scanner snapshot is available.",
    };
  }

  if (snapshot.expiresAt > now) {
    memoryCache = {
      response: asResponse(snapshot),
      expiresAt: Math.min(
        snapshot.expiresAt,
        now + MEMORY_TTL_MS
      ),
    };
  }

  return {
    available: true,
    marketMode: "STOCKS",
    timeframe: "1D",
    completedCandlesOnly: true,
    sessionDate: snapshot.sessionDate,
    sessionTimeZone: "America/New_York",
    generatedAt: snapshot.generatedAt,
    totalAssets: snapshot.totalAssets,
    analyzedAssets: snapshot.analyzedAssets,

    columns: [
      "symbol",
      "direction",
      "structure",
      "rsi",
      "dailyChangePercent",
      "momentumStage",
      "conviction",
      "volume",
    ],

    rows: snapshot.rows.flatMap(row =>
      row.available
        ? [[
            row.symbol,
            row.direction,
            row.structure,
            row.rsi,
            row.dailyChangePercent,
            row.momentumStage,
            row.conviction,
            row.volume,
          ]]
        : []
    ),

    unavailableAssets: snapshot.rows.flatMap(row =>
      row.available
        ? []
        : [{
            symbol: row.symbol,
            reason: row.reason,
          }]
    ),
  };
}

export async function getSharedStockDailyScan(): Promise<ScanResponse> {
  if (process.env.MARKET_SCANNER_ENABLED !== "true") {
    return {
      status: "DISABLED",
      snapshot: null,
    };
  }

  const now = Date.now();

  if (
    memoryCache &&
    memoryCache.expiresAt > now
  ) {
    return memoryCache.response;
  }

  if (inFlight) return inFlight;

  inFlight = refreshSharedScan()
    .then(response => {
      memoryCache = {
        response,
        expiresAt: Math.min(
          Date.now() +
            (response.status === "REFRESHING"
              ? 5_000
              : MEMORY_TTL_MS),
          response.snapshot?.expiresAt ??
            Number.MAX_SAFE_INTEGER
        ),
      };

      return response;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
