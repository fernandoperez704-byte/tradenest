import type {
  SpotDailyScanResult,
} from "@/lib/market/marketScanner";

export type ScannerMarketMode = "SPOT" | "STOCKS";

type Snapshot = {
  marketMode: ScannerMarketMode;
  sessionDate?: string;
  sessionValidUntil?: number;
  dayStart: number;
  generatedAt: number;
  expiresAt: number;
  totalAssets: number;
  analyzedAssets: number;
  rows: SpotDailyScanResult[];
};

export type ScanResponse = {
  status: "READY" | "PARTIAL" | "REFRESHING" | "DISABLED";
  snapshot: Snapshot | null;
};

const cached = new Map<
  ScannerMarketMode,
  ScanResponse
>();

const pending = new Map<
  ScannerMarketMode,
  Promise<ScanResponse>
>();

export async function loadScanner(
  marketMode: ScannerMarketMode = "SPOT"
): Promise<ScanResponse> {
  const existing = cached.get(marketMode);

  if (
    existing?.snapshot &&
    existing.snapshot.expiresAt > Date.now()
  ) {
    return existing;
  }

  const activeRequest = pending.get(marketMode);

  if (activeRequest) {
    return activeRequest;
  }

  const endpoint =
    marketMode === "SPOT"
      ? "/api/market-scanner"
      : `/api/market-scanner?marketMode=${marketMode}`;

  const request = fetch(endpoint, {
    method: "POST",
    cache: "no-store",
  })
    .then(async response => {
      const data = await response.json();

      if (response.status === 401) {
        throw new Error("Sign in to use the market scanner.");
      }

      if (
        !response.ok &&
        data.status !== "DISABLED"
      ) {
        throw new Error(
          "Market scanner temporarily unavailable."
        );
      }

      const result = data as ScanResponse;

      if (
        result.snapshot &&
        result.snapshot.marketMode !== marketMode
      ) {
        throw new Error("Scanner market mismatch.");
      }

      if (
        result.snapshot &&
        (
          result.status === "READY" ||
          result.status === "PARTIAL"
        )
      ) {
        cached.set(marketMode, result);
      }

      return result;
    })
    .finally(() => {
      pending.delete(marketMode);
    });

  pending.set(marketMode, request);

  return request;
}
