import { NextResponse } from "next/server";
import { getGlobalFuturesSymbol } from "@/lib/market/globalFuturesAssets";
import {
  getInstruments,
  getMarketSummary,
  numberOrNull,
  positiveOrNull,
} from "@/lib/market/globalFuturesData";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Global Futures data is not enabled." },
      { status: 503 }
    );
  }

  try {
    const [instruments, summary] = await Promise.all([
      getInstruments(),
      getMarketSummary(),
    ]);

    if (instruments.length === 0) {
      throw new Error("No eligible Global Futures instruments");
    }

    const quotes = new Map(
      summary.map((item) => [
        item.instrument_name,
        item,
      ])
    );

    const assets = instruments.map((instrument) => {
      const quote =
        quotes.get(instrument.instrument_name) ?? {};

      return {
        symbol: getGlobalFuturesSymbol(
          instrument.instrument_name
        ),
        contractSymbol: instrument.base_currency,
        instrumentName: instrument.instrument_name,
        quoteCurrency: "USDC",

        price: positiveOrNull(quote.last),
        markPrice: positiveOrNull(quote.mark_price),
        bid: positiveOrNull(quote.bid_price),
        ask: positiveOrNull(quote.ask_price),

        high24h: positiveOrNull(quote.high),
        low24h: positiveOrNull(quote.low),
        priceChange: numberOrNull(quote.price_change),
        volume24h: numberOrNull(quote.volume),
        volumeUsd24h: numberOrNull(quote.volume_usd),

        currentFunding: numberOrNull(
          quote.current_funding
        ),
        funding8h: numberOrNull(quote.funding_8h),

        contractSize: positiveOrNull(
          instrument.contract_size
        ),
        minimumQuantity: positiveOrNull(
          instrument.min_trade_amount
        ),
        tickSize: positiveOrNull(
          instrument.tick_size
        ),
        tickSizeSteps: Array.isArray(
          instrument.tick_size_steps
        )
          ? instrument.tick_size_steps
          : [],

        maxLeverage: positiveOrNull(
          instrument.max_leverage
        ),
        maxNonDefaultLeverage: positiveOrNull(
          instrument.max_non_default_leverage
        ),

        makerFeeRate: numberOrNull(
          instrument.maker_commission
        ),
        takerFeeRate: numberOrNull(
          instrument.taker_commission
        ),
        maxLiquidationFeeRate: numberOrNull(
          instrument.max_liquidation_commission
        ),

        productGroup: instrument.product_group ?? null,
        creationTimestamp: numberOrNull(
          instrument.creation_timestamp
        ),
        quoteTimestamp: numberOrNull(
          quote.creation_timestamp
        ),
      };
    });

    return NextResponse.json(assets);
  } catch (error) {
    console.error("Global Futures data failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch Global Futures data" },
      { status: 502 }
    );
  }
}