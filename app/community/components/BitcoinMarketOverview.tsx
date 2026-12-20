"use client";

import { useSharedBitcoinMarketData } from "./BitcoinMarketProvider";

import type {
  BitcoinDailyAnalysis,
} from "@/lib/news/validateDailyMarketBrief";

type BitcoinMarketOverviewProps = {
  analysis?: BitcoinDailyAnalysis;
};


export default function BitcoinMarketOverview({
  analysis,
}: BitcoinMarketOverviewProps) {
  const {
    price,
    change24h,
    intelligence,
  } = useSharedBitcoinMarketData();

  const originalSnapshot = analysis?.snapshot;

  const significantPriceChange =
    originalSnapshot &&
    price !== null &&
    originalSnapshot.price > 0
      ? Math.abs(
          (price - originalSnapshot.price) /
            originalSnapshot.price
        ) >= 0.03
      : false;

  const directionChanged =
    originalSnapshot && intelligence
      ? intelligence.direction !==
        originalSnapshot.direction
      : false;

  const structureChanged =
    originalSnapshot && intelligence
      ? intelligence.structure !==
        originalSnapshot.structure
      : false;

  const supportBroken =
    originalSnapshot?.nearestSupport &&
    price !== null
      ? price < originalSnapshot.nearestSupport.low
      : false;

  const resistanceBroken =
    originalSnapshot?.nearestResistance &&
    price !== null
      ? price > originalSnapshot.nearestResistance.high
      : false;

  const marketConditionsChanged =
    significantPriceChange ||
    directionChanged ||
    structureChanged ||
    supportBroken ||
    resistanceBroken;

  return (
    <section className="flex h-full flex-col">
      <p className="hidden text-xs font-bold uppercase tracking-[0.2em] text-cyan-400 2xl:block">
        Bitcoin Market Overview
      </p>

      <div className="mt-3 hidden 2xl:block">
        <div className="flex items-center justify-between gap-2">
          <p className="text-base text-zinc-400">
            BTC/USD
          </p>

          <p className="text-xl font-bold tabular-nums text-white">
            {price !== null
              ? price.toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                })
              : "—"}
          </p>
        </div>

        {change24h !== null && (
          <p
            className={`text-right text-base font-semibold tabular-nums ${
              change24h > 0
                ? "text-emerald-400"
                : change24h < 0
                  ? "text-red-400"
                  : "text-white"
            }`}
          >
            {change24h > 0 ? "+" : ""}
            {change24h.toFixed(2)}%
            <span className="ml-2 font-normal text-zinc-500">
              24h
            </span>
          </p>
        )}
      </div>

      <div className="hidden 2xl:mt-2 2xl:block 2xl:border-t 2xl:border-zinc-800 2xl:pt-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
          Daily Technical Overview
        </p>

        <div className="mt-2 space-y-0 leading-5">
          <div className="flex items-start justify-between gap-2">
            <p className="shrink-0 text-base text-zinc-400">
              Market Direction
            </p>

            <p
              className={`text-right text-base font-semibold ${
                intelligence?.direction === "BULLISH"
                  ? "text-emerald-400"
                  : intelligence?.direction === "BEARISH"
                    ? "text-red-400"
                    : "text-white"
              }`}
            >
              {intelligence?.direction ?? "—"}
            </p>
          </div>

          <div className="flex items-start justify-between gap-2">
            <p className="shrink-0 text-base text-zinc-400">
              Market Structure
            </p>

            <p
              className={`text-right text-base font-semibold ${
                intelligence?.structure.startsWith("BULLISH") ||
                intelligence?.structure === "HIGHER_HIGHS"
                  ? "text-emerald-400"
                  : intelligence?.structure.startsWith("BEARISH") ||
                      intelligence?.structure === "LOWER_LOWS"
                    ? "text-red-400"
                    : "text-white"
              }`}
            >
              {intelligence?.structure.replace(/_/g, " ") ?? "—"}
            </p>
          </div>

          <div className="flex items-start justify-between gap-2">
            <p className="shrink-0 text-base text-zinc-400">
              Nearest Support
            </p>

            <p className="text-right text-base font-semibold tabular-nums text-emerald-400">
              {intelligence?.nearestSupport
                ? intelligence.nearestSupport.low ===
                  intelligence.nearestSupport.high
                  ? `$${intelligence.nearestSupport.low.toLocaleString("en-US")}`
                  : `$${intelligence.nearestSupport.low.toLocaleString("en-US")} – $${intelligence.nearestSupport.high.toLocaleString("en-US")}`
                : "—"}
            </p>
          </div>

          <div className="flex items-start justify-between gap-2">
            <p className="shrink-0 text-base text-zinc-400">
              Nearest Resistance
            </p>

            <p className="text-right text-base font-semibold tabular-nums text-red-400">
              {intelligence?.nearestResistance
                ? intelligence.nearestResistance.low ===
                  intelligence.nearestResistance.high
                  ? `$${intelligence.nearestResistance.low.toLocaleString("en-US")}`
                  : `$${intelligence.nearestResistance.low.toLocaleString("en-US")} – $${intelligence.nearestResistance.high.toLocaleString("en-US")}`
                : "—"}
            </p>
          </div>
        </div>
      </div>

      {analysis && (
        <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-zinc-800 pt-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
            Gaby's Market Analysis
          </p>

          <p className="mt-1 text-xs text-zinc-500">
            {new Date(analysis.generatedAt).toLocaleString(
              "en-US",
              {
                timeZone: "America/New_York",
                month: "long",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              }
            )} ET
          </p>

          {marketConditionsChanged && (
            <div className="mt-3 border-l-2 border-amber-400 pl-3">
              <p className="text-sm font-semibold text-amber-400">
                Market conditions have changed
              </p>

              <p className="mt-1 text-sm leading-5 text-zinc-400">
                Gaby's earlier analysis may no longer reflect
                current market conditions.
                <span className="hidden 2xl:inline">
                  {" "}Refer to the updated technical overview above.
                </span>
              </p>
            </div>
          )}

          <div className="education-scrollbar mt-3 min-h-0 flex-1 overflow-y-auto pr-2">
            <p className="whitespace-pre-wrap text-base leading-7 text-zinc-300">
              {analysis.explanation}
            </p>
          </div>
        </div>
      )}

      {!analysis && (
        <div className="2xl:mt-2 2xl:border-t 2xl:border-zinc-800 2xl:pt-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
            Gaby's Market Analysis
          </p>

          <p className="mt-2 text-base leading-7 text-zinc-400">
            Gaby's daily Bitcoin analysis is not yet available.
          </p>
        </div>
      )}
    </section>
  );
}