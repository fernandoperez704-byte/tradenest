"use client";

import { useEffect, useState, useRef, type ReactNode } from "react";
import type { DailyMarketTopic } from "@/lib/news/validateDailyMarketBrief";
import type { DailyMarketHeadline } from "@/lib/news/getDailyMarketBrief";
import GabyDailyTopic from "./GabyDailyTopic";

type CommunityHeaderSliderProps = {
  children: ReactNode;
  topic?: DailyMarketTopic;
  headline?: DailyMarketHeadline;
  displayDate?: string;
};

export default function CommunityHeaderSlider({
  children,
  topic,
  headline,
  displayDate,
}: CommunityHeaderSliderProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const touchStart = useRef<number | null>(null);

  const slideCount = headline ? 3 : 2;
  const insightSlide = headline ? 2 : 1;

  useEffect(() => {
    if (!topic || expanded) return;

    const timer = window.setTimeout(() => {
      setActiveSlide((current) => (current + 1) % slideCount);
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [topic, expanded, activeSlide, slideCount]);

  if (!topic || !displayDate) {
    return <>{children}</>;
  }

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

                <h2 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-white">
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

            <div
              className="w-full shrink-0"
              inert={activeSlide !== insightSlide}
            >
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
                Gaby&apos;s Insight
              </p>

              <h2 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-white">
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
          </div>
        </div>

        <div className="mt-3 flex justify-center gap-2">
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
              {headline && activeSlide === 1 ? (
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
              ) : (
                <GabyDailyTopic
                  topic={topic}
                  displayDate={displayDate}
                />
              )}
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