import { NextResponse } from "next/server";
import { getGlobalFuturesProductId } from "@/lib/market/globalFuturesAssets";

import {
  BASE_URL,
  getInstruments,
  numberOrNull,
} from "@/lib/market/globalFuturesData";

import {
  GLOBAL_FUTURES_CHART_RESOLUTIONS as resolutions,
  aggregateGlobalFuturesCandles,
  getGlobalFuturesSourceTail,
  type GlobalFuturesCandle as Candle,
} from "@/lib/market/globalFuturesChart";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Global Futures data is not enabled." },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);

    const includeLiveSeed =
      searchParams.get("live") === "1";

    const symbol = (
      searchParams.get("symbol") ?? "BTC"
    ).toUpperCase();

    const timeframe =
      searchParams.get("timeframe") ?? "1M";

    if (
      !/^[A-Z0-9]{1,32}$/.test(symbol) ||
      !Object.prototype.hasOwnProperty.call(
        resolutions,
        timeframe
      )
    ) {
      return NextResponse.json(
        { error: "Invalid symbol or timeframe" },
        { status: 400 }
      );
    }

    const productId = getGlobalFuturesProductId(symbol);

    if (!productId) {
      return NextResponse.json(
        { error: "Unsupported Global Futures asset" },
        { status: 400 }
      );
    }

    const instruments = await getInstruments();

    const instrument = instruments.find(
      (item) => item.instrument_name === productId
    );

    if (
      !instrument ||
      typeof instrument.instrument_name !== "string"
    ) {
      return NextResponse.json(
        { error: "Unsupported Global Futures instrument" },
        { status: 400 }
      );
    }

    const creationTimestamp = numberOrNull(
      instrument.creation_timestamp
    );

    const now = Date.now();

    if (
      creationTimestamp === null ||
      creationTimestamp <= 0 ||
      creationTimestamp > now
    ) {
      throw new Error("Invalid instrument history start");
    }

    const config = resolutions[timeframe];

    const fullHistory =
      timeframe === "1W" || timeframe === "1MO";

    const recentStart =
      timeframe === "4H"
        ? Math.floor(now / config.duration) *
            config.duration -
          599 * config.duration
        : now - 600 * config.duration;

    const start = fullHistory
      ? creationTimestamp
      : Math.max(creationTimestamp, recentStart);

    const params = new URLSearchParams({
      instrument_name: instrument.instrument_name,
      start_timestamp: String(start),
      end_timestamp: String(now),
      resolution: config.resolution,
    });

    const response = await fetch(
      `${BASE_URL}/get_tradingview_chart_data?${params}`,
      {
        cache: "no-store",
        headers: {
          "User-Agent": "TradeNestX",
        },
        signal: AbortSignal.timeout(20000),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Global Futures candles failed: ${response.status}`
      );
    }

    const body = await response.json();
    const data = body.result;

    if (body.error || !data) {
      throw new Error("Invalid candle response");
    }

    if (data.status === "no_data") {
      return NextResponse.json(
        includeLiveSeed
          ? {
              candles: [],
              sourceCandles: [],
              resolution: config.resolution,
              snapshotAt: now,
            }
          : []
      );
    }

    if (data.status !== "ok" || !Array.isArray(data.ticks)) {
      throw new Error("Unexpected candle status");
    }

    const fields = [
      "open",
      "high",
      "low",
      "close",
      "volume",
    ];

    if (
      fields.some(
        (field) =>
          !Array.isArray(data[field]) ||
          data[field].length !== data.ticks.length
      )
    ) {
      throw new Error("Inconsistent candle arrays");
    }

    const unique = new Map<number, Candle>();

    for (let i = 0; i < data.ticks.length; i++) {
      const time = numberOrNull(data.ticks[i]);
      const open = numberOrNull(data.open[i]);
      const high = numberOrNull(data.high[i]);
      const low = numberOrNull(data.low[i]);
      const close = numberOrNull(data.close[i]);
      const volume = numberOrNull(data.volume[i]);

      if (
        time === null ||
        open === null ||
        high === null ||
        low === null ||
        close === null ||
        volume === null ||
        time <= 0 ||
        time > now ||
        open <= 0 ||
        high <= 0 ||
        low <= 0 ||
        close <= 0 ||
        high < Math.max(open, close) ||
        low > Math.min(open, close) ||
        volume < 0
      ) {
        throw new Error("Invalid historical candle");
      }

      unique.set(time, {
        time: String(time),
        price: close,
        open,
        high,
        low,
        close,
        volume,
      });
    }

    const candles = Array.from(unique.values()).sort(
      (a, b) => Number(a.time) - Number(b.time)
    );

    const result =
      timeframe === "4H" || fullHistory
        ? aggregateGlobalFuturesCandles(candles, timeframe)
        : candles;

    const displayCandles =
      fullHistory ? result : result.slice(-600);

    if (includeLiveSeed) {
      return NextResponse.json({
        candles: displayCandles,
        sourceCandles: getGlobalFuturesSourceTail(
          candles,
          displayCandles,
          timeframe
        ),
        resolution: config.resolution,
        snapshotAt: now,
      });
    }

    return NextResponse.json(displayCandles);
  } catch (error) {
    console.error("Global Futures candles failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch Global Futures candles" },
      { status: 502 }
    );
  }
}