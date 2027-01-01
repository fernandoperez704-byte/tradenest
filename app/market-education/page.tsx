"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import Link from "next/link";
import {
  Bitcoin,
  TrendingUp,
  Layers,
  Globe,
  ChevronRight,
} from "lucide-react";
import Navbar from "../components/Navbar";
import MarketEducationSidebar from "./components/MarketEducationSidebar";
import BlockchainTechnologyLesson from "./modules/BlockchainTechnologyLesson";
import StablecoinsLesson from "./modules/StablecoinsLesson";
import CryptocurrencyWalletsLesson from "./modules/CryptocurrencyWalletsLesson";
import TokenomicsLesson from "./modules/TokenomicsLesson";
import NFTsLesson from "./modules/NFTsLesson";
import DeFiLesson from "./modules/DeFiLesson";
import BitcoinHalvingLesson from "./modules/BitcoinHalvingLesson";
import CryptoStakingLesson from "./modules/CryptoStakingLesson";
import CryptoScamsLesson from "./modules/CryptoScamsLesson";
import MemeCoinsLesson from "./modules/MemeCoinsLesson";
import WhitePapersLesson from "./modules/WhitePapersLesson";
import DividendsLesson from "./modules/DividendsLesson";
import EarningsLesson from "./modules/EarningsLesson";
import IPOsLesson from "./modules/IPOsLesson";
import FundamentalsLesson from "./modules/FundamentalsLesson";
import ETFsIndexesLesson from "./modules/ETFsIndexesLesson";
import MarketSectorsLesson from "./modules/MarketSectorsLesson";
import StockSplitsBuybacksLesson from "./modules/StockSplitsBuybacksLesson";
import EconomicEventsLesson from "./modules/EconomicEventsLesson";
import BondsTreasuriesLesson from "./modules/BondsTreasuriesLesson";
import FuturesContractsLesson from "./modules/FuturesContractsLesson";
import PerpetualFuturesLesson from "./modules/PerpetualFuturesLesson";
import FundingRatesLesson from "./modules/FundingRatesLesson";
import ContractExpirationRolloverLesson from "./modules/ContractExpirationRolloverLesson";
import HedgingLesson from "./modules/HedgingLesson";

const lessonModules: Record<
  string,
  ComponentType<{ onBack?: () => void }>
> = {
  "blockchain-technology": BlockchainTechnologyLesson,
  "stablecoins": StablecoinsLesson,
  "cryptocurrency-wallets": CryptocurrencyWalletsLesson,
  "tokenomics": TokenomicsLesson,
  "nfts": NFTsLesson,
  "defi": DeFiLesson,
  "bitcoin-halving": BitcoinHalvingLesson,
  "crypto-staking": CryptoStakingLesson,
  "crypto-scams": CryptoScamsLesson,
  "meme-coins": MemeCoinsLesson,
  "white-papers": WhitePapersLesson,
  "dividends": DividendsLesson,
  "earnings": EarningsLesson,
  "ipos": IPOsLesson,
  "fundamentals": FundamentalsLesson,
  "etfs-indexes": ETFsIndexesLesson,
  "market-sectors": MarketSectorsLesson,
  "stock-splits-buybacks": StockSplitsBuybacksLesson,
  "economic-events": EconomicEventsLesson,
  "bonds-treasuries": BondsTreasuriesLesson,
  "futures-contracts": FuturesContractsLesson,
  "perpetual-futures": PerpetualFuturesLesson,
  "funding-rates": FundingRatesLesson,
  "contract-expiration-rollover": ContractExpirationRolloverLesson,
  "hedging": HedgingLesson,
};

const topics = [
{
  id: "blockchain-technology",
  title: "Blockchain Technology",
  category: "crypto",
  description:
    "Understand how blockchain works, decentralization, network consensus, and real-world applications.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/blockchain-technology.png",
},
{
  id: "stablecoins",
  title: "Stablecoins",
  category: "crypto",
  description:
    "Learn how stablecoins maintain their value, the different types, real-world uses, and important risks.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/stablecoins.png",
},

{
  id: "cryptocurrency-wallets",
  title: "Cryptocurrency Wallets",
  category: "crypto",
  description:
    "Learn how crypto wallets work, wallet types, private keys, recovery methods, and security risks.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/cryptocurrency-wallets.png",
},

{
  id: "tokenomics",
  title: "Tokenomics",
  category: "crypto",
  description:
    "Understand token supply, distribution, market capitalization, issuance, and economic incentives.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/tokenomics.png",
},

{
  id: "nfts",
  title: "NFTs",
  category: "crypto",
  description:
    "Understand non-fungible tokens, digital ownership, minting, marketplaces, real-world applications, and risks.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/nfts.png",
},

{
  id: "defi",
  title: "Decentralized Finance (DeFi)",
  category: "crypto",
  description:
    "Learn how decentralized exchanges, liquidity pools, lending, borrowing, yield farming, and financial protocols work.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/defi.png",
},

{
  id: "bitcoin-halving",
  title: "Bitcoin Halving",
  category: "crypto",
  description:
    "Understand Bitcoin halving, historical events, mining economics, issuance schedules, and market expectations.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/bitcoin-halving.png",
},

{
  id: "crypto-staking",
  title: "Crypto Staking",
  category: "crypto",
  description:
    "Understand staking methods, validator rewards, withdrawal conditions, liquid staking, and financial risks.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/crypto-staking.png",
},

{
  id: "crypto-scams",
  title: "Crypto Scams & Fraud",
  category: "crypto",
  description:
    "Understand cryptocurrency scams, fraudulent investment schemes, market manipulation, warning signs, and project verification.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/crypto-scams.png",
},

{
  id: "meme-coins",
  title: "Meme Coins",
  category: "crypto",
  description:
    "Understand meme coins, internet culture, community dynamics, speculative demand, popularity cycles, and financial risks.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/meme-coins.png",
},

{
  id: "white-papers",
  title: "Cryptocurrency White Papers",
  category: "crypto",
  description:
    "Learn how to interpret white papers, evaluate technical proposals, understand development roadmaps, and verify project claims.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/white-papers.png",
},

{
  id: "dividends",
  title: "Dividends",
  category: "stocks",
  description:
    "Learn how dividends work, payment schedules, important dates, dividend yield, payout ratios, and stability.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/dividends.png",
},
{
  id: "earnings",
  title: "Earnings",
  category: "stocks",
  description:
    "Learn how revenue, profit, EPS, analyst expectations, guidance, and earnings reports affect how investors evaluate companies.",
  href: "/market-education",
  available: true,
   backgroundImage: "/market-education/earnings.png",

},
{
  id: "ipos",
  title: "IPOs",
  category: "stocks",
  description:
    "IPO pricing, going public, listing day, lockups, and risks.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/ipos.png",
},
{
  id: "fundamentals",
  title: "Fundamentals",
  category: "stocks",
  description:
    "Revenue, profit, cash flow, debt, EPS, P/E, and company health.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/fundamentals.png",
},
{
  id: "etfs-indexes",
  title: "ETFs & Indexes",
  category: "stocks",
  description:
    "Diversification, expense ratios, sectors, ETFs, and major indexes.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/etfs-indexes.png",
},
{
  id: "futures-contracts",
  title: "Futures Contracts",
  category: "futures",
  description:
    "Understand contract specifications, standardized units, tick values, notional value and settlement mechanics.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/futures-contracts.png",
},
{
  id: "perpetual-futures",
  title: "Perpetual Futures",
  category: "futures",
  description: "Understand continuous contracts, reference prices and their connection to underlying markets.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/perpetual-futures.png",
},

{
  id: "funding-rates",
  title: "Funding Rates",
  category: "futures",
  description: "Understand funding calculations, payment intervals and accumulated funding in perpetual futures markets.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/funding-rates.png",
},

{
  id: "contract-expiration-rollover",
  title: "Contract Expiration & Rollover",
  category: "futures",
  description: "Understand contract maturities, rollover mechanics, calendar spreads and continuous futures charts.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/contract-expiration-rollover.png",
},

{
  id: "hedging",
  title: "Hedging",
  category: "futures",
  description: "Understand opposing exposures, hedge ratios and basis risk.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/hedging.png",
},

{
  id: "economic-events",
  title: "Economic Events",
  category: "economic",
  description:
    "Inflation, interest rates, Fed decisions, jobs reports, and GDP.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/economic-events.png",
},
{
  id: "market-sectors",
  title: "Market Sectors",
  category: "stocks",
  description:
    "Technology, healthcare, financials, energy, consumer sectors, and sector rotation.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/market-sectors.png",
},
{
  id: "stock-splits-buybacks",
  title: "Stock Splits & Buybacks",
  category: "stocks",
  description:
    "Stock splits, reverse splits, share buybacks, and shares outstanding.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/stock-splits-buybacks.png",
},

{
  id: "bonds-treasuries",
  title: "Bonds & Treasuries",
  category: "economic",
  description:
    "Bonds, Treasury securities, yields, maturity, interest rates, and bond prices.",
  href: "/market-education",
  available: true,
  backgroundImage: "/market-education/bonds-treasuries.png",
},


];

export default function MarketEducationPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<string | null>(null);
  const [desktopLesson, setDesktopLesson] = useState("blockchain-technology");
  const lessonContentRef = useRef<HTMLDivElement>(null);

  const DesktopLesson =
    lessonModules[desktopLesson] ??
    BlockchainTechnologyLesson;

  const MobileLesson =
    selectedLesson ? lessonModules[selectedLesson] : null;

  useEffect(() => {
    const handlePopState = () => {
      setSelectedLesson(window.history.state?.marketEducationLesson ?? null);
    };

    handlePopState();

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedLesson]);

  useEffect(() => {
    if (lessonContentRef.current) {
      lessonContentRef.current.scrollTop = 0;
    }
  }, [desktopLesson]);

  function openLesson(lessonId: string) {
    window.history.pushState(
      {
        ...window.history.state,
        marketEducationLesson: lessonId,
      },
      "",
      "/market-education"
    );

    setSelectedLesson(lessonId);
  }

  function closeLesson() {
    window.history.back();
  }

  const categories = [
    { id: "crypto", title: "Crypto Market" },
    { id: "stocks", title: "Stock Market" },
    { id: "futures", title: "Futures & Derivatives" },
    { id: "economic", title: "Economic Calendar" },
  ];

  const categoryIcons: Record<string, typeof Bitcoin> = {
    crypto: Bitcoin,
    stocks: TrendingUp,
    futures: Layers,
    economic: Globe,
  };

  return (
    <>
      <Navbar />

      {/* DESKTOP LESSON LAYOUT */}

      <main className="hidden bg-black text-white xl:block xl:h-[calc(100dvh-78px)] xl:overflow-hidden xl:px-4 xl:pt-2 xl:pb-8">

        <div className="mx-auto grid h-full min-h-0 w-full max-w-[1780px] grid-cols-[220px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-4 px-6">

          <MarketEducationSidebar
            selectedLesson={desktopLesson}
            registeredLessons={Object.keys(lessonModules)}
            onSelectLesson={setDesktopLesson}
          />

          <div
            ref={lessonContentRef}
            className="min-h-0 min-w-0 overflow-y-auto pr-2 pt-4 education-scrollbar"
          >

            <div className="mx-auto w-full max-w-[1200px] px-8">

              <DesktopLesson />

            </div>

          </div>

        </div>

      </main>

      {/* MOBILE LESSON CONTENT */}

      {MobileLesson && (
        <main className="min-h-screen bg-black px-6 py-8 text-white xl:hidden">
          <div className="mx-auto w-full max-w-[1200px]">
            <MobileLesson onBack={closeLesson} />
          </div>
        </main>
      )}

      {/* MOBILE LESSON LIST */}

      <main className={`min-h-[calc(100dvh-64px)] bg-black px-6 pb-8 text-white xl:hidden ${
        MobileLesson ? "hidden" : ""
      }`}>
        <div className="mx-auto flex w-full max-w-[1200px] flex-col">
          <div className="sticky top-[64px] z-40 bg-black pb-2 pt-4">
            <div className="text-center">
              <h1 className="text-2xl font-black text-white sm:text-4xl">
                Market Education
            </h1>

            <p className="mx-auto mt-1 max-w-2xl text-xs text-zinc-400">
              Learn how companies, investments, and financial markets work.
            </p>
          </div>


          </div>

          <nav
            aria-label="Market education categories"
            className="mt-5 border-t border-zinc-800"
          >
            {categories.map((category) => {
              const expanded =
                selectedCategory === category.id;

              const CategoryIcon =
                categoryIcons[category.id] ?? Layers;

              const sectionId =
                "mobile-education-" + category.id;

              return (
                <section
                  key={category.id}
                  className="border-b border-zinc-800"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={sectionId}
                    onClick={() =>
                      setSelectedCategory(
                        expanded ? null : category.id
                      )
                    }
                    className={
                      "flex min-h-[60px] w-full items-center gap-3 px-1 py-4 text-left text-lg font-bold transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-cyan-400 " +
                      (expanded
                        ? "text-cyan-400"
                        : "text-white hover:text-cyan-300")
                    }
                  >
                    <CategoryIcon
                      size={21}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className={
                        "shrink-0 " +
                        (expanded
                          ? "text-cyan-400"
                          : "text-zinc-400")
                      }
                    />

                    <span className="min-w-0 flex-1">
                      {category.id === "economic"
                        ? "Economy"
                        : category.id === "futures"
                          ? "Futures"
                          : category.title}
                    </span>

                    <ChevronRight
                      size={20}
                      strokeWidth={2}
                      aria-hidden="true"
                      className={
                        "shrink-0 transition-transform duration-200 motion-reduce:transition-none " +
                        (expanded
                          ? "rotate-90 text-cyan-400"
                          : "text-zinc-500")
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
                      <div className="mb-4 ml-3 grid gap-1 border-l border-zinc-800 pl-4 sm:gap-5 md:grid-cols-2">

    {topics
      .filter((topic) => topic.category === category.id)
      .map((topic) =>
  topic.available ? (
    <Link
      key={topic.title}
      href={
        topic.id && lessonModules[topic.id]
          ? "/market-education"
          : topic.href
      }
      onClick={(event) => {
        if (topic.id && lessonModules[topic.id]) {
          event.preventDefault();
          openLesson(topic.id);
        }
      }}
      className="group relative flex min-h-[48px] flex-col justify-center border-b border-white/10 bg-transparent bg-[length:0_0] bg-no-repeat px-1 py-3 transition-all duration-200 hover:text-cyan-400 sm:h-[175px] sm:justify-end sm:overflow-hidden sm:rounded-xl sm:border sm:border-white/10 sm:bg-cover sm:bg-center sm:p-4 sm:hover:-translate-y-1 sm:hover:border-cyan-400/50"
      style={
        topic.backgroundImage
          ? {
              backgroundImage: `linear-gradient(
                to top,
                rgba(0, 0, 0, 0.98) 0%,
                rgba(0, 0, 0, 0.85) 25%,
                rgba(0, 0, 0, 0.25) 65%,
                rgba(0, 0, 0, 0.05) 100%
              ), url("${topic.backgroundImage}")`,
            }
          : undefined
      }
    >

      <h3 className="text-base font-black text-white">
        {topic.title}
      </h3>


    </Link>
  ) : (
    <div
      key={topic.title}
      className="relative flex min-h-[200px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0f172a] p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-black text-white">
          {topic.title}
        </h2>

        <span className="shrink-0 rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-black text-zinc-500">
          COMING SOON
        </span>
      </div>

      <p className="mt-3 text-sm leading-6 text-zinc-400">
        {topic.description}
      </p>

      <div className="mt-auto pt-5">
        <span className="text-xs font-bold text-zinc-600">
          Coming soon
        </span>
      </div>
    </div>
      )
    )}

                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </nav>

        </div>
        <style jsx global>{`
          .market-lessons-scroll {
            scrollbar-width: thin;
            scrollbar-color: #475569 transparent;
          }

          .market-lessons-scroll::-webkit-scrollbar {
            width: 6px;
          }

          .market-lessons-scroll::-webkit-scrollbar-track {
            background: transparent;
          }

          .market-lessons-scroll::-webkit-scrollbar-thumb {
            background: #475569;
            border-radius: 999px;
          }

          .market-lessons-scroll::-webkit-scrollbar-thumb:hover {
            background: #64748b;
          }
        `}</style>
      </main>
    </>
  );
}