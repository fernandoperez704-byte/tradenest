import { STOCK_WATCHLIST } from "@/app/simulator/data/stockWatchlist";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const symbols = STOCK_WATCHLIST.map((stock) => stock.symbol).join(",");

    const response = await fetch(
      `https://data.alpaca.markets/v2/stocks/snapshots?symbols=${symbols}&feed=iex`,
      {
        headers: {
          "APCA-API-KEY-ID": process.env.ALPACA_API_KEY!,
          "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET!,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json({ error }, { status: response.status });
    }

    const data = await response.json();

    function validPrice(value: unknown): number | null {
      return typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
        ? value
        : null;
    }

    const prices = Object.entries(data).map(
      ([symbol, snapshot]: [string, any]) => {
        const price =
          validPrice(snapshot?.latestTrade?.p) ??
          validPrice(snapshot?.minuteBar?.c) ??
          validPrice(snapshot?.dailyBar?.c);

        const previousClose = validPrice(
          snapshot?.prevDailyBar?.c
        );

        const dayHigh = validPrice(snapshot?.dailyBar?.h);
        const dayLow = validPrice(snapshot?.dailyBar?.l);

        const dayChangePercent =
          price !== null && previousClose !== null
            ? ((price - previousClose) / previousClose) * 100
            : null;

        const latestQuote = snapshot?.latestQuote;

        function validSize(value: unknown): number | null {
          return typeof value === "number" &&
            Number.isSafeInteger(value) &&
            value > 0
            ? value
            : null;
        }

        const bidSizeLots = validSize(latestQuote?.bs);
        const askSizeLots = validSize(latestQuote?.as);

        const bestBid =
          bidSizeLots !== null
            ? validPrice(latestQuote?.bp)
            : null;

        const bestAsk =
          askSizeLots !== null
            ? validPrice(latestQuote?.ap)
            : null;

        const validSpread =
          bestBid !== null &&
          bestAsk !== null &&
          bestAsk >= bestBid;

        const quoteTimestamp =
          typeof latestQuote?.t === "string" &&
          Number.isFinite(Date.parse(latestQuote.t))
            ? latestQuote.t
            : null;

        return {
          symbol,
          price,
          quote: {
            bestBid,
            bestAsk,
            bidSizeLots: bestBid !== null ? bidSizeLots : null,
            askSizeLots: bestAsk !== null ? askSizeLots : null,
            spread: validSpread
              ? Number((bestAsk! - bestBid!).toFixed(8))
              : null,
            mid: validSpread
              ? (bestBid! + bestAsk!) / 2
              : null,
            timestamp: quoteTimestamp,
            source: "ALPACA_IEX",
          },
          previousClose,
          dayChangePercent,
          dayHigh,
          dayLow,
          dayBarTime: snapshot?.dailyBar?.t ?? null,
          previousDayBarTime: snapshot?.prevDailyBar?.t ?? null,
        };
      }
    );

    return NextResponse.json(prices);
  } catch (error) {
    console.error("Stock prices failed:", error);
    return NextResponse.json({ error: "Failed to load stock prices" }, { status: 500 });
  }
}