"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const categories = [
  { id: "crypto", label: "Crypto" },
  { id: "stocks", label: "Stocks" },
  { id: "economic", label: "Economy" },
];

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
    category: string;
  } | null>(null);

  const selectedCategory =
    categorySelection?.pathname === pathname
      ? categorySelection.category
      : activeLesson?.category ?? "crypto";

  return (
    <aside className="hidden h-full min-h-0 min-w-0 flex-col overflow-hidden border-r border-zinc-800 bg-black px-3 py-4 pr-4 xl:flex">

      {/* SIDEBAR HEADER */}

      <div className="shrink-0">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.15em] text-cyan-400">
          Lessons
        </p>

        {/* CATEGORY NAVIGATION */}

        <div className="mb-4 grid grid-cols-[1fr_1fr_1.15fr] gap-1.5 border-b border-zinc-800 pb-4">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() =>
                setCategorySelection({
                  pathname,
                  category: category.id,
                })
              }
              aria-pressed={selectedCategory === category.id}
              className={`rounded-md border px-1 py-2 text-center text-xs font-bold transition ${
                selectedCategory === category.id
                  ? "border-cyan-400 bg-cyan-400 text-black"
                  : "border-zinc-700 text-zinc-400 hover:border-cyan-400 hover:text-cyan-400"
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      {/* LESSON NAVIGATION */}

      <nav className="min-h-0 flex-1 -mr-4 space-y-1 overflow-y-auto pr-4 education-scrollbar">
        {lessons
          .filter(
            (lesson) => lesson.category === selectedCategory
          )
          .map((lesson) => {
            const isRegistered =
              registeredLessons.includes(lesson.id);

            const href =
              isRegistered || lesson.id === "blockchain-technology"
                ? "/market-education"
                : `/market-education/${lesson.id}`;

            const isActive = activeLesson?.id === lesson.id;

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
                aria-current={isActive ? "page" : undefined}
                className={`block w-full rounded-r-md border-l-[3px] px-3 py-3 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? "border-cyan-400 bg-cyan-400/10 text-cyan-400"
                    : "border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <span className="leading-5">
                  {lesson.label}
                </span>
              </Link>
            );
          })}
      </nav>
    </aside>
  );
}