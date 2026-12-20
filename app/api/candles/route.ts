import { NextResponse } from "next/server";
import { getCoinbaseCandles } from "@/lib/market/coinbaseCandles";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const symbol = searchParams.get("symbol") || "BTC";
    const timeframe = searchParams.get("timeframe") || "1M";

    const requestedStart = Number(searchParams.get("start"));
    const requestedEnd = Number(searchParams.get("end"));

    const candles = await getCoinbaseCandles(
      symbol,
      timeframe,
      requestedStart,
      requestedEnd
    );

    return NextResponse.json(candles);
  } catch (error) {
    console.error("Candles API failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch candles" },
      { status: 500 }
    );
  }
}