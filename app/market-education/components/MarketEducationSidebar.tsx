"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bitcoin,
  TrendingUp,
  Layers,
  Globe,
  ChevronRight,
} from "lucide-react";

const categories = [
  { id: "crypto", label: "Crypto" },
  { id: "stocks", label: "Stocks" },
  { id: "futures", label: "Futures" },
  { id: "economic", label: "Economy" },
];

const categoryIcons: Record<string, typeof Bitcoin> = {
  crypto: Bitcoin,
  stocks: TrendingUp,
  futures: Layers,
  economic: Globe,
};

const lessons = [
  { id: "blockchain-technology", label: "Blockchain Technology", category: "crypto" },
  { id: "stablecoins", label: "Stablecoins", category: "crypto" },
  { id: "cryptocurrency-wallets", label: "Cryptocurrency Wallets", category: "crypto" },
  { id: "tokenomics", label: "Tokenomics", category: "crypto" },
  { id: "nfts", label: "NFTs", category: "crypto" },
  { id: "defi", label: "Decentralized Finance (DeFi)", category: "crypto" },
  { id: "bitcoin-halving", label: "Bitcoin Halving", category: "crypto" },
  { id: "crypto-staking", label: "Crypto Staking", category: "crypto" },
  { id: "crypto-scams", label: "Crypto Scams & Fraud", category: "crypto" },
  { id: "meme-coins", label: "Meme Coins", category: "crypto" },
  { id: "white-papers", label: "Cryptocurrency White Papers", category: "crypto" },

  { id: "dividends", label: "Dividends", category: "stocks" },
  { id: "earnings", label: "Earnings", category: "stocks" },
  { id: "ipos", label: "IPOs", category: "stocks" },
  { id: "fundamentals", label: "Fundamentals", category: "stocks" },
  { id: "etfs-indexes", label: "ETFs & Indexes", category: "stocks" },
  { id: "market-sectors", label: "Market Sectors", category: "stocks" },
  { id: "stock-splits-buybacks", label: "Stock Splits & Buybacks", category: "stocks" },

  { id: "futures-contracts", label: "Futures Contracts", category: "futures" },
  { id: "perpetual-futures", label: "Perpetual Futures", category: "futures" },
  { id: "funding-rates", label: "Funding Rates", category: "futures" },
  { id: "contract-expiration-rollover", label: "Contract Expiration & Rollover", category: "futures" },
  { id: "hedging", label: "Hedging", category: "futures" },

  { id: "economic-events", label: "Economic Events", category: "economic" },
  { id: "bonds-treasuries", label: "Bonds & Treasuries", category: "economic" },
];

type MarketEducationSidebarProps = {
  selectedLesson?: string;
  registeredLessons?: string[];
  onSelectLesson?: (lessonId: string) => void;
};

export default function MarketEducationSidebar({
  selectedLesson,
  registeredLessons = [],
  onSelectLesson,
}: MarketEducationSidebarProps) {
  const pathname = usePathname();

  const activeLesson = lessons.find(
    (lesson) =>
      pathname === "/market-education"
        ? lesson.id === (selectedLesson ?? "blockchain-technology")
        : pathname === `/market-education/${lesson.id}`
  );

  const [categorySelection, setCategorySelection] = useState<{
    pathname: string;
    activeLessonId?: string;
    category: string | null;
  } | null>(null);

  const expandedCategory =
    categorySelection?.pathname === pathname &&
    categorySelection?.activeLessonId === activeLesson?.id
      ? categorySelection.category
      : activeLesson?.category ?? "crypto";

  return (
    <aside className="hidden h-full min-h-0 min-w-0 flex-col overflow-hidden border-r border-zinc-800 bg-black px-3 py-4 pr-4 xl:flex">

      <div className="shrink-0 px-1">
        <p className="mb-5 text-xs font-bold uppercase tracking-[0.15em] text-cyan-400">
          Lessons
        </p>
      </div>

      <nav
        aria-label="Market education lessons"
        className="min-h-0 flex-1 -mr-4 overflow-y-auto pr-4 education-scrollbar"
      >
        {categories.map((category) => {
          const expanded = expandedCategory === category.id;
          const containsActiveLesson =
            activeLesson?.category === category.id;

          const CategoryIcon =
            categoryIcons[category.id] ?? Layers;

          const sectionId =
            "education-category-" + category.id;

          return (
            <div
              key={category.id}
              className="border-b border-zinc-800/80"
            >
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={sectionId}
                onClick={() =>
                  setCategorySelection({
                    pathname,
                    activeLessonId: activeLesson?.id,
                    category: expanded ? null : category.id,
                  })
                }
                className={
                  "group flex min-h-[48px] w-full items-center gap-2.5 px-1 py-3 text-left text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-cyan-400 " +
                  (expanded
                    ? "text-cyan-400"
                    : containsActiveLesson
                      ? "text-cyan-300/80 hover:text-cyan-400"
                      : "text-zinc-400 hover:text-white")
                }
              >
                <CategoryIcon
                  size={17}
                  strokeWidth={1.8}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <span className="min-w-0 flex-1 leading-5">
                  {category.label}
                </span>

                <ChevronRight
                  size={16}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={
                    "shrink-0 transition-transform duration-200 motion-reduce:transition-none " +
                    (expanded ? "rotate-90" : "")
                  }
                />
              </button>

              <div
                id={sectionId}
                inert={!expanded}
                className={
                  "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none " +
                  (expanded
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0")
                }
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="mb-3 ml-3 space-y-1 border-l border-zinc-800 pl-2">

                    {lessons
                      .filter(
                        (lesson) => lesson.category === category.id
                      )
                      .map((lesson) => {
                        const isRegistered =
                          registeredLessons.includes(lesson.id);

                        const href =
                          isRegistered ||
                          lesson.id === "blockchain-technology"
                            ? "/market-education"
                            : "/market-education/" + lesson.id;

                        const isActive =
                          activeLesson?.id === lesson.id;

                        return (
                          <Link
                            key={lesson.id}
                            href={href}
                            onClick={(event) => {
                              if (isRegistered && onSelectLesson) {
                                event.preventDefault();
                                onSelectLesson(lesson.id);
                              }
                            }}
                            aria-current={
                              isActive ? "page" : undefined
                            }
                            className={
                              "block w-full rounded-r-md border-l-2 px-2.5 py-2.5 text-left text-sm font-medium leading-5 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-cyan-400 " +
                              (isActive
                                ? "border-cyan-400 bg-cyan-400/10 text-cyan-400"
                                : "border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-white")
                            }
                          >
                            {lesson.label}
                          </Link>
                        );
                      })}

                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
