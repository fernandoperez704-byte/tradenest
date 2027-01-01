"use client";

import Link from "next/link";
import { useState } from "react";
import {
  GraduationCap,
  TrendingUp,
  ChevronRight,
} from "lucide-react";

type LessonItem = {
  id: string;
  label: string;
};

type LearnSidebarProps = {
  mode: "BASIC" | "ADVANCED";
  lessons: LessonItem[];
  activeLesson: string;
  setActiveLesson: (lesson: string) => void;
  completedLessons?: string[];
  isAdvancedUnlocked?: boolean;
};

export default function LearnSidebar({
  mode,
  lessons,
  activeLesson,
  setActiveLesson,
  completedLessons = [],

}: LearnSidebarProps) {
  const [collapsedMode, setCollapsedMode] =
    useState<LearnSidebarProps["mode"] | null>(null);

  const completedCount = lessons.filter(
    (lesson) => completedLessons.includes(lesson.id)
  ).length;

  const progress =
    lessons.length > 0
      ? (completedCount / lessons.length) * 100
      : 0;

  const levels = [
    {
      id: "BASIC",
      label: "Basic",
      href: "/learn",
      icon: GraduationCap,
    },
    {
      id: "ADVANCED",
      label: "Advanced",
      href: "/learn/advanced",
      icon: TrendingUp,
    },
  ] as const;

  return (
    <aside className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-black px-3 py-4 xl:border-r xl:border-zinc-800 xl:pr-4">

      <div className="shrink-0 px-1">
        <p className="mb-5 text-xs font-bold uppercase tracking-[0.15em] text-cyan-400">
          Lessons
        </p>
      </div>

      <nav
        aria-label="Learning paths"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        {levels.map((level) => {
          const isCurrent = mode === level.id;

          const expanded =
            isCurrent && collapsedMode !== level.id;

          const showProgress =
            isCurrent &&
            level.id === "BASIC" &&
            lessons.length > 0;

          const LevelIcon = level.icon;

          const sectionId =
            "learn-level-" + level.id.toLowerCase();

          const headerClass =
            "flex min-h-[48px] w-full shrink-0 items-center gap-2.5 px-1 py-3 text-left text-base font-bold transition-colors xl:text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-cyan-400 " +
            (isCurrent
              ? "text-cyan-400"
              : "text-zinc-400 hover:text-white");

          const headerContent = (
            <>
              <LevelIcon
                size={19}
                strokeWidth={1.8}
                aria-hidden="true"
                className="shrink-0"
              />

              <span className="min-w-0 flex-1">
                {level.label}
              </span>

              {showProgress && (
                <span className="shrink-0 text-xs font-bold tabular-nums text-cyan-400">
                  {completedCount}/{lessons.length}
                </span>
              )}

              <ChevronRight
                size={16}
                strokeWidth={2}
                aria-hidden="true"
                className={
                  "shrink-0 transition-transform duration-200 motion-reduce:transition-none " +
                  (expanded ? "rotate-90" : "")
                }
              />
            </>
          );

          return (
            <section
              key={level.id}
              className={
                "flex min-h-0 flex-col border-b border-zinc-800 " +
                (expanded ? "shrink" : "shrink-0")
              }
            >
              {isCurrent ? (
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={sectionId}
                  onClick={() =>
                    setCollapsedMode(
                      expanded ? level.id : null
                    )
                  }
                  className={headerClass}
                >
                  {headerContent}
                </button>
              ) : (
                <Link
                  href={level.href}
                  className={headerClass}
                >
                  {headerContent}
                </Link>
              )}

              {showProgress && (
                <div
                  role="progressbar"
                  aria-label="Basic lesson completion"
                  aria-valuemin={0}
                  aria-valuemax={lessons.length}
                  aria-valuenow={completedCount}
                  className="mx-1 mb-3 h-[3px] shrink-0 overflow-hidden rounded-full bg-zinc-800"
                >
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: progress + "%" }}
                  />
                </div>
              )}

              {isCurrent && (
                <div
                  id={sectionId}
                  inert={!expanded}
                  className={
                    "grid min-h-0 transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none " +
                    (expanded
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0")
                  }
                >
                  <div className="min-h-0 overflow-y-auto education-scrollbar max-xl:![scrollbar-width:none] max-xl:[&::-webkit-scrollbar]:!hidden xl:[scrollbar-width:thin]">

                    <div className="mb-3 ml-3 space-y-1 border-l border-zinc-800 pl-2 pr-1">

                      {lessons.map((lesson) => {
                        const isCompleted =
                          completedLessons.includes(lesson.id);

                        const isActive =
                          activeLesson === lesson.id;

                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() =>
                              setActiveLesson(lesson.id)
                            }
                            aria-current={
                              isActive ? "page" : undefined
                            }
                            className={
                              "block min-h-[48px] w-full rounded-r-md border-l-2 px-2.5 py-2.5 text-left text-base font-medium transition-colors xl:min-h-0 xl:text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-cyan-400 " +
                              (isActive
                                ? "border-cyan-400 bg-cyan-400/10 text-cyan-400"
                                : "border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-white")
                            }
                          >
                            <div className="flex items-center justify-between gap-2">

                              <span className="min-w-0 leading-5">
                                {lesson.label}
                              </span>

                              {mode === "BASIC" && isCompleted && (
                                <span
                                  title="Lesson completed"
                                  role="img"
                                  aria-label="Lesson completed"
                                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-emerald-950"
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  >
                                    <path d="m6 12 4 4 8-8" />
                                  </svg>
                                </span>
                              )}

                            </div>
                          </button>
                        );
                      })}

                    </div>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </nav>
    </aside>
  );
}
