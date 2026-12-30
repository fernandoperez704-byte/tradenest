import type {
  SpotDailyScanResult,
} from "@/lib/market/marketScanner";

type Snapshot = {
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

let cached: ScanResponse | null = null;
let pending: Promise<ScanResponse> | null = null;

export async function loadScanner(): Promise<ScanResponse> {
  if (
    cached?.snapshot &&
    cached.snapshot.expiresAt > Date.now()
  ) {
    return cached;
  }

  if (pending) return pending;

  pending = fetch("/api/market-scanner", {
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
        (
          result.status === "READY" ||
          result.status === "PARTIAL"
        )
      ) {
        cached = result;
      }

      return result;
    })
    .finally(() => {
      pending = null;
    });

  return pending;
}
