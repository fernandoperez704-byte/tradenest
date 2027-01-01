"use client";

import { useState, useRef, useEffect } from "react";
import Navbar from "@/app/components/Navbar";
import LearnSidebar from "../components/LearnSidebar";
import MovingAverageLesson from "./modules/MovingAverageLesson";
import MarketStructureLesson from "./modules/MarketStructureLesson";
import RsiMomentumLesson from "./modules/RsiMomentumLesson";
import FuturesLeverageLesson from "./modules/FuturesLeverageLesson";
import FibonacciRetracementLesson from "./modules/FibonacciRetracementLesson";
import TrendLinesLesson from "./modules/TrendLinesLesson";
import MarketCorrectionsLesson from "./modules/MarketCorrectionsLesson";
import SupplyDemandLesson from "./modules/SupplyDemandLesson";


const advancedLessons = [
  { id: "moving-averages", label: "Moving Averages" },
  { id: "market-structure", label: "Market Structure" },
  { id: "rsi-momentum", label: "RSI & Momentum" },

  { id: "futures-leverage", label: "Futures & Leverage" },
  { id: "fibonacci-retracement", label: "Fibonacci Retracement" },
  { id: "trend-lines", label: "Trend Lines" },
  { id: "market-corrections", label: "Market Corrections" },
  { id: "supplydemand", label: "Supply & Demand Zones" },
];

export default function AdvancedLearnPage() {
  const [activeLesson, setActiveLesson] = useState("moving-averages");
  const [mobileLessonOpen, setMobileLessonOpen] = useState(false);

  const lessonContentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (lessonContentRef.current) {
      lessonContentRef.current.scrollTop = 0;
    }
  }, [activeLesson, mobileLessonOpen]);

  // Handle native browser back and forward navigation.
  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      const lesson = event.state?.advancedAcademyLesson;

      if (lesson && advancedLessons.some((item) => item.id === lesson)) {
        setActiveLesson(lesson);
        setMobileLessonOpen(true);
      } else {
        setMobileLessonOpen(false);
      }
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  function handleSelectLesson(lesson: string) {
    setActiveLesson(lesson);

    if (window.innerWidth < 1280) {
      window.history.pushState(
        {
          ...window.history.state,
          advancedAcademyLesson: lesson,
        },
        "",
        window.location.href
      );
    }

    setMobileLessonOpen(true);
  }

  return (
    <>
      <Navbar />

      <main className="page-shell !pt-0 !min-h-0 !pb-0 h-[calc(100dvh-78px)] max-md:h-[calc(100dvh/0.9-78px)] overflow-hidden xl:!pb-8">
        <div className="mx-auto h-full w-full max-w-[1780px] px-1 xl:px-6">
          <div className="grid h-full min-h-0 grid-cols-1 grid-rows-[minmax(0,1fr)] gap-4 overflow-hidden pt-2 xl:grid-cols-[220px_minmax(0,1fr)]">

            {/* Lesson Selection */}

            <div
              className={`min-h-0 min-w-0 overflow-y-auto education-scrollbar ${
                mobileLessonOpen ? "hidden xl:block" : "block"
              }`}
            >
              <LearnSidebar
                mode="ADVANCED"
                lessons={advancedLessons}
                activeLesson={activeLesson}
                setActiveLesson={handleSelectLesson}
                isAdvancedUnlocked={true}
              />
            </div>

            {/* Lesson Content */}

            <section
              ref={lessonContentRef}
              className={`min-h-0 min-w-0 overflow-y-auto bg-black px-0 xl:pr-2 education-scrollbar ${
                mobileLessonOpen ? "block" : "hidden xl:block"
              }`}
            >

              {/* Mobile Back Navigation */}

              <div className="px-3 pt-3 xl:hidden">
                <button
                  type="button"
                  onClick={() => {
                    if (window.history.state?.advancedAcademyLesson) {
                      window.history.back();
                    } else {
                      setMobileLessonOpen(false);
                    }
                  }}
                  className="text-sm font-medium text-cyan-400 transition hover:text-cyan-300"
                >
                  ← Back to Lessons
                </button>
              </div>

              {activeLesson === "moving-averages" && <MovingAverageLesson />}
              {activeLesson === "market-structure" && <MarketStructureLesson />}
              {activeLesson === "rsi-momentum" && <RsiMomentumLesson />}

              {activeLesson === "futures-leverage" && <FuturesLeverageLesson />}
              {activeLesson === "fibonacci-retracement" && <FibonacciRetracementLesson />}
              {activeLesson === "trend-lines" && <TrendLinesLesson />}
              {activeLesson === "market-corrections" && <MarketCorrectionsLesson />}
              {activeLesson === "supplydemand" && <SupplyDemandLesson />}

            </section>

          </div>
        </div>
      </main>
    </>
  );
}