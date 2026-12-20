"use client";

import { useEffect, useState, useRef, type ReactNode } from "react";
import type {
  DailyMarketTopic,
  BitcoinDailyAnalysis,
} from "@/lib/news/validateDailyMarketBrief";
import type { DailyMarketHeadline } from "@/lib/news/getDailyMarketBrief";
import GabyDailyTopic from "./GabyDailyTopic";
import BitcoinMarketOverview from "./BitcoinMarketOverview";
import { useSharedBitcoinMarketData } from "./BitcoinMarketProvider";

type CommunityHeaderSliderProps = {
  children: ReactNode;
  topic?: DailyMarketTopic;
  headline?: DailyMarketHeadline;
  displayDate?: string;
  bitcoinAnalysis?: BitcoinDailyAnalysis;
};

export default function CommunityHeaderSlider({
  children,
  topic,
  headline,
  displayDate,
  bitcoinAnalysis,
}: CommunityHeaderSliderProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const touchStart = useRef<number | null>(null);

  const {
    price,
    change24h,
    intelligence,
  } = useSharedBitcoinMarketData();

  const hasInsight = Boolean(topic && displayDate);
  const hasHeadline = Boolean(headline);

  const slideCount =
    2 + Number(hasHeadline) + Number(hasInsight);

  const insightSlide = hasHeadline ? 2 : 1;
  const bitcoinSlide = slideCount - 1;

  useEffect(() => {
    if (expanded) return;

    const timer = window.setTimeout(() => {
      setActiveSlide((current) => (current + 1) % slideCount);
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [topic, expanded, activeSlide, slideCount]);

  return (
    <>
      <div className="hidden 2xl:block">
        {children}
      </div>

      <div className="2xl:hidden">
        <div
          className="overflow-hidden touch-pan-y"
          onTouchStart={(event) => {
            touchStart.current = event.touches[0].clientX;
          }}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
          onTouchEnd={(event) => {
            if (touchStart.current === null || expanded) {
              touchStart.current = null;
              return;
            }

            const distance =
              touchStart.current - event.changedTouches[0].clientX;

            if (distance > 50) {
              setActiveSlide(
                (current) => (current + 1) % slideCount
              );
            } else if (distance < -50) {
              setActiveSlide(
                (current) =>
                  (current - 1 + slideCount) % slideCount
              );
            }

            touchStart.current = null;
          }}
        >
          <div
            className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
            style={{
              transform: `translateX(-${activeSlide * 100}%)`,
            }}
          >
            <div
              className="w-full shrink-0"
              inert={activeSlide !== 0}
            >
              {children}
            </div>

            {headline && (
              <div
                className="w-full shrink-0"
                inert={activeSlide !== 1}
              >
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
                  Market News
                </p>

                <h2 className="mt-2 line-clamp-3 text-sm font-bold leading-snug text-white">
                  {headline.title}
                </h2>

                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="mt-2 text-xs font-semibold text-cyan-400 transition-colors hover:text-white"
                >
                  Read full news &rarr;
                </button>
              </div>
            )}

            {topic && displayDate && (
              <div
                className="w-full shrink-0"
                inert={activeSlide !== insightSlide}
              >
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
                  Gaby&apos;s Insight
                </p>

                <h2 className="mt-2 line-clamp-3 text-sm font-bold leading-snug text-white">
                  {topic.title}
                </h2>

                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="mt-2 text-xs font-semibold text-cyan-400 transition-colors hover:text-white"
                >
                  Read full insight &rarr;
                </button>
              </div>
            )}

            <div
              className="w-full shrink-0"
              inert={activeSlide !== bitcoinSlide}
            >
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
                Bitcoin Market Overview
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-xl font-bold tabular-nums text-white">
                  {price !== null
                    ? price.toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      })
                    : "—"}
                </p>

                {change24h !== null && (
                  <p
                    className={`text-sm font-semibold tabular-nums ${
                      change24h > 0
                        ? "text-emerald-400"
                        : change24h < 0
                          ? "text-red-400"
                          : "text-white"
                    }`}
                  >
                    {change24h > 0 ? "+" : ""}
                    {change24h.toFixed(2)}%
                    <span className="ml-1 font-normal text-zinc-500">
                      24h
                    </span>
                  </p>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-zinc-400">
                  Daily Direction:{" "}
                  <span
                    className={`font-semibold ${
                      intelligence?.direction === "BULLISH"
                        ? "text-emerald-400"
                        : intelligence?.direction === "BEARISH"
                          ? "text-red-400"
                          : "text-white"
                    }`}
                  >
                    {intelligence?.direction ?? "—"}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="text-xs font-semibold text-cyan-400 transition-colors hover:text-white"
                >
                  View full analysis &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-center gap-1">
          {Array.from(
            { length: slideCount },
            (_, slide) => slide
          ).map((slide) => (
            <button
              key={slide}
              type="button"
              aria-label={
                slide === 0
                  ? "Show Community"
                  : slide === bitcoinSlide
                    ? "Show Bitcoin Market Overview"
                    : slide === insightSlide
                      ? "Show Gaby's Insight"
                      : "Show Market News"
              }
              aria-pressed={activeSlide === slide}
              onClick={() => {
                setExpanded(false);
                setActiveSlide(slide);
              }}
              className="flex h-6 w-6 items-center justify-center"
            >
              <span
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeSlide === slide
                    ? "w-5 bg-cyan-400"
                    : "w-1.5 bg-zinc-700"
                }`}
              />
            </button>
          ))}
        </div>

        {expanded && activeSlide !== 0 && (
          <div className="mt-4 border-t border-zinc-800 pt-4">
            <div className="max-h-[35dvh] overflow-y-auto overscroll-contain pr-2 education-scrollbar">
              {activeSlide === bitcoinSlide ? (
                <BitcoinMarketOverview
                  analysis={bitcoinAnalysis}
                />
              ) : headline && activeSlide === 1 ? (
                <>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
                    Market News
                  </p>

                  <h2 className="mt-3 text-xl font-bold leading-snug text-white">
                    {headline.title}
                  </h2>

                  <p className="mt-3 text-xs text-zinc-500">
                    {headline.source} · {headline.publishedAt}
                  </p>

                  <p className="mt-4 whitespace-pre-line text-base leading-7 text-zinc-300">
                    {headline.summary}
                  </p>
                </>
              ) : topic && displayDate ? (
                <GabyDailyTopic
                  topic={topic}
                  displayDate={displayDate}
                />
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="mt-4 text-sm font-semibold text-cyan-400"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </>
  );
}