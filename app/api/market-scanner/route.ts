import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import {
  getSharedSpotDailyScan,
} from "@/lib/market/marketScannerCache";

import {
  getSharedStockDailyScan,
} from "@/lib/market/stockMarketScannerCache";

import {
  loadSpotDailyScan,
} from "@/lib/market/marketScannerData";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const marketMode =
      new URL(request.url).searchParams.get("marketMode") ??
      "SPOT";

    if (
      marketMode !== "SPOT" &&
      marketMode !== "STOCKS"
    ) {
      return NextResponse.json(
        { error: "Unsupported scanner market." },
        { status: 400 }
      );
    }

    const result =
      marketMode === "STOCKS"
        ? await getSharedStockDailyScan()
        : await getSharedSpotDailyScan(loadSpotDailyScan);

    return NextResponse.json(result, {
      status:
        result.status === "DISABLED"
          ? 503
          : result.status === "REFRESHING"
            ? 202
            : 200,

      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[Market Scanner API]", error);

    return NextResponse.json(
      { error: "Market scanner temporarily unavailable." },
      { status: 500 }
    );
  }
}