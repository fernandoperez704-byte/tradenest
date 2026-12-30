import "server-only";

import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/firebaseAdmin";
import { WATCHLIST } from "@/app/simulator/data/watchlist";

import type {
  SpotDailyScanResult,
} from "./marketScanner";

const DAY_MS = 86_400_000;
const RETRY_MS = 30 * 60_000;
const LEASE_MS = 5 * 60_000;
const MEMORY_TTL_MS = 30_000;

const symbols = WATCHLIST.map(item => item.symbol);

type ScanSnapshot = {
  marketMode: "SPOT";
  timeframe: "1D";
  dayStart: number;
  generatedAt: number;
  expiresAt: number;
  totalAssets: number;
  analyzedAssets: number;
  rows: SpotDailyScanResult[];
};

type ScanResponse =
  | {
      status: "READY" | "PARTIAL";
      snapshot: ScanSnapshot;
    }
  | {
      status: "REFRESHING" | "DISABLED";
      snapshot: ScanSnapshot | null;
    };

type ScanLoader = (
  requestedSymbols: string[],
  now: number
) => Promise<SpotDailyScanResult[]>;

let memoryCache: {
  response: ScanResponse;
  expiresAt: number;
  dayStart: number;
} | null = null;

let inFlight: Promise<ScanResponse> | null = null;

function getSnapshot(
  value: unknown
): ScanSnapshot | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const snapshot = value as ScanSnapshot;

  if (
    snapshot.marketMode !== "SPOT" ||
    snapshot.timeframe !== "1D" ||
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

function shouldRetry(row: SpotDailyScanResult) {
  return (
    !row.available &&
    row.reason !== "Insufficient candle history."
  );
}

function asResponse(
  snapshot: ScanSnapshot
): ScanResponse {
  return {
    status:
      snapshot.analyzedAssets === snapshot.totalAssets
        ? "READY"
        : "PARTIAL",
    snapshot,
  };
}

async function loadSharedScan(
  loader: ScanLoader
): Promise<ScanResponse> {
  const now = Date.now();
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;

  const ref = adminDb
    .collection("marketScanner")
    .doc("spot-daily-v1");

  const existing = await ref.get();

  const cached = getSnapshot(
    existing.data()?.snapshot
  );

  if (
    cached &&
    cached.dayStart === dayStart &&
    cached.expiresAt > now
  ) {
    return asResponse(cached);
  }

  const token = randomUUID();

  const reservation = await adminDb.runTransaction(
    async transaction => {
      const doc = await transaction.get(ref);
      const data = doc.data();

      const snapshot = getSnapshot(data?.snapshot);

      if (
        snapshot &&
        snapshot.dayStart === dayStart &&
        snapshot.expiresAt > Date.now()
      ) {
        return {
          reserved: false,
          response: asResponse(snapshot),
          previous: null,
        };
      }

      if (Number(data?.leaseUntil) > Date.now()) {
        return {
          reserved: false,
          response: {
            status: "REFRESHING",
            snapshot:
              snapshot?.dayStart === dayStart
                ? snapshot
                : null,
          } as ScanResponse,
          previous: null,
        };
      }

      transaction.set(
        ref,
        {
          leaseToken: token,
          leaseUntil: Date.now() + LEASE_MS,
        },
        { merge: true }
      );

      return {
        reserved: true,
        response: null,
        previous:
          snapshot?.dayStart === dayStart
            ? snapshot
            : null,
      };
    }
  );

  if (!reservation.reserved) {
    return reservation.response!;
  }

  const available = new Map<
    string,
    SpotDailyScanResult
  >();

  for (const row of reservation.previous?.rows ?? []) {
    if (!shouldRetry(row)) {
      available.set(row.symbol, row);
    }
  }

  const missing = symbols.filter(
    symbol => !available.has(symbol)
  );

  try {
    const loaded = await loader(missing, now);

    for (const row of loaded) {
      if (missing.some(symbol => symbol === row.symbol)) {
        available.set(row.symbol, row);
      }
    }
  } catch {
    console.error("[Market Scanner] Refresh failed.");
  }

  const rows: SpotDailyScanResult[] = symbols.map(
    symbol =>
      available.get(symbol) ?? {
        symbol,
        available: false,
        reason: "Market data temporarily unavailable.",
      }
  );

  const analyzedAssets = rows.filter(
    row => row.available
  ).length;

  const generatedAt = Date.now();

  const snapshot: ScanSnapshot = {
    marketMode: "SPOT",
    timeframe: "1D",
    dayStart,
    generatedAt,

    expiresAt:
      rows.every(row => !shouldRetry(row))
        ? dayStart + DAY_MS
        : Math.min(
            dayStart + DAY_MS,
            generatedAt + RETRY_MS
          ),

    totalAssets: symbols.length,
    analyzedAssets,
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
          snapshot: JSON.parse(
            JSON.stringify(snapshot)
          ),
          leaseToken: null,
          leaseUntil: 0,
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
}

export async function getSharedSpotDailyScan(
  loader: ScanLoader
): Promise<ScanResponse> {
  if (process.env.MARKET_SCANNER_ENABLED !== "true") {
    return {
      status: "DISABLED",
      snapshot: null,
    };
  }

  const now = Date.now();
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;

  if (
    memoryCache &&
    memoryCache.dayStart === dayStart &&
    memoryCache.expiresAt > now
  ) {
    return memoryCache.response;
  }

  if (inFlight) return inFlight;

  inFlight = loadSharedScan(loader)
    .then(response => {
      memoryCache = {
        response,
        dayStart,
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

export async function readGabySpotDailyScan() {
  if (
    process.env.MARKET_SCANNER_ENABLED !== "true"
  ) {
    return {
      available: false,
      reason: "Market scanner is disabled.",
    };
  }

  const now = Date.now();
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;

  let snapshot =
    memoryCache?.dayStart === dayStart &&
    memoryCache.expiresAt > now
      ? memoryCache.response.snapshot
      : null;

  if (!snapshot) {
    const doc = await adminDb
      .collection("marketScanner")
      .doc("spot-daily-v1")
      .get();

    snapshot = getSnapshot(
      doc.data()?.snapshot
    );
  }

  if (
    !snapshot ||
    snapshot.dayStart !== dayStart
  ) {
    return {
      available: false,
      reason: "No current completed daily scanner snapshot is available.",
    };
  }

  if (snapshot.expiresAt > now) {
    memoryCache = {
      response: asResponse(snapshot),
      dayStart,
      expiresAt: Math.min(
        snapshot.expiresAt,
        now + MEMORY_TTL_MS
      ),
    };
  }

  return {
    available: true,
    marketMode: "SPOT",
    timeframe: "1D",
    completedCandlesOnly: true,
    candleTime: dayStart - DAY_MS,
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
