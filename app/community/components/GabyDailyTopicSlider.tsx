"use client";

import { useEffect, useState } from "react";
import type { DailyMarketTopic } from "@/lib/news/validateDailyMarketBrief";
import type { DailyMarketHeadline } from "@/lib/news/getDailyMarketBrief";
import GabyDailyTopic from "./GabyDailyTopic";

type GabyDailyTopicSliderProps = {
  topic: DailyMarketTopic;
  headline?: DailyMarketHeadline;
  displayDate: string;
};

export default function GabyDailyTopicSlider({
  topic,
  headline,
  displayDate,
}: GabyDailyTopicSliderProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!headline || hovered || focused) return;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current === 0 ? 1 : 0));
    }, 15000);

    return () => window.clearInterval(timer);
  }, [headline, hovered, focused, activeSlide]);

  if (!headline) {
    return (
      <GabyDailyTopic
        topic={topic}
        displayDate={displayDate}
      />
    );
  }

  return (
    <div
      className="flex h-full min-h-0 flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
    >
      <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
        Gaby&apos;s Daily Topic
      </p>

      <p className="mt-2 text-xs text-zinc-500">
        {displayDate}
      </p>

      <div className="mt-4 min-h-0 flex-1 overflow-hidden">
        <div
          className="flex h-full transition-transform duration-500 ease-in-out motion-reduce:transition-none"
          style={{
            transform: `translateX(-${activeSlide * 100}%)`,
          }}
        >
          <div
            className="h-full w-full shrink-0 overflow-y-auto overscroll-contain pr-2 education-scrollbar"
            inert={activeSlide !== 0}
          >
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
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
          </div>

          <div
            className="h-full w-full shrink-0 overflow-y-auto overscroll-contain pr-2 education-scrollbar"
            inert={activeSlide !== 1}
          >
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              Gaby&apos;s Insight
            </p>

            <h2 className="mt-3 text-xl font-bold leading-snug text-white">
              {topic.title}
            </h2>

            <p className="mt-4 whitespace-pre-line text-base leading-7 text-zinc-300">
              {topic.explanation}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex shrink-0 items-center justify-center gap-2 border-t border-zinc-800 pt-3">
        {["Market News", "Gaby's Insight"].map((label, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={activeSlide === index}
            onClick={(event) => {
              setActiveSlide(index);

              if (event.detail > 0) {
                event.currentTarget.blur();
              }
            }}
            className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${
              activeSlide === index
                ? "bg-cyan-500/10 text-cyan-400"
                : "text-zinc-500 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}