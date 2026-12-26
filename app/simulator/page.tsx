"use client";

import Navbar from "../components/Navbar";
import GabySimulatorCoach from "../components/GabySimulatorCoach";
import WatchlistPanel from "./components/WatchlistPanel";
import ChartWorkspace from "./components/ChartWorkspace";
import { useHorizontalLineTool } from "./hooks/useHorizontalLineTool";
import { useTrendLineTool } from "./hooks/useTrendLineTool";
import { useFibonacciRetracementTool } from "./hooks/useFibonacciRetracementTool";
import { usePriceRangeMeasurementTool } from "./hooks/usePriceRangeMeasurementTool";
import StockTradingPanel from "./components/StockTradingPanel";
import SpotTradingPanel from "./components/SpotTradingPanel";
import OffshoreFuturesTradingPanel from "./components/OffshoreFuturesTradingPanel";
import CoinbaseFuturesTradingPanel from "./components/CoinbaseFuturesTradingPanel";
import AccountSummaryCard from "./components/AccountSummaryCard";
import PortfolioPanel from "./components/PortfolioPanel";
import PortfolioTabs from "./components/PortfolioTabs";
import PortfolioPositions from "./components/PortfolioPositions";
import PortfolioHistory from "./components/PortfolioHistory";
import PortfolioOrders from "./components/PortfolioOrders";
import InfoPanel, {
  type InfoPanelContent,
} from "./components/InfoPanel";
import SimulatorTour from "./components/SimulatorTour";
import { WATCHLIST } from "./data/watchlist";
import {
  CRYPTO_ASSETS,
  COINBASE_SPOT_PRODUCT_IDS,
  getCryptoPriceFormat,
} from "@/lib/market/cryptoAssets";
import {
  COINBASE_FUTURES_PRODUCT_IDS,
  COINBASE_FUTURES_CONTRACT_SIZES,
  buildCoinbaseFuturesPosition,
  getCoinbaseFuturesLiveMarginDetails,
  getCoinbaseFuturesLiquidationPrice,
  isValidCoinbaseFuturesMarginRates,
  type CoinbaseFuturesMarginRates,
  getCoinbaseFuturesPriceFormat,
} from "./data/coinbaseFutures";
import { createCoinbaseFuturesOrderBook } from "./data/coinbaseFuturesOrderBook";
import { useCoinbaseFuturesTopOfBook } from "./hooks/useCoinbaseFuturesTopOfBook";
import { STOCK_WATCHLIST, type StockSymbol } from "./data/stockWatchlist";
import { useStockMarket } from "./hooks/useStockMarket";
import {
  subscribeToCoinbaseMarket,
} from "@/lib/market/coinbaseWebSocket";
import { useStockTrading } from "./hooks/useStockTrading";
import { useTraderDevelopment } from "./hooks/useTraderDevelopment";


import { useClerk, useUser } from "@clerk/nextjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createChart,
  ColorType,
  CrosshairMode,
CandlestickSeries,
HistogramSeries,
LineSeries,
} from "lightweight-charts";

import {
  getMarketIntelligence,
  getMultiTimeframeAnalysis,
  getMovingAverageAnalysis,
  calculateSMA,
  getStructureAnalysis,
  getPriceLocation,
  getEntryQuality,
  buildMarketAnalysisSummary,
  getRejectionCandles,
} from "@/lib/gabyMarketIntelligence";

import { reviewTrade } from "@/lib/tradeReview/reviewTrade";

import {
  detectMarketTrendline,
  type DetectedTrendline,
} from "@/lib/marketTrendline";



import type {
  PricePoint,
  AssetSymbol,
  Trade,
  FuturesCloseReason,
} from "./types/simulator";

import type {
  GabyChartHighlight,
  GabyChartDrawing,
} from "./types/gabyChartHighlight";

type SimulatorSymbol = AssetSymbol | StockSymbol;

const startingBalance = 10000;
const feeRate = 0.006;

const spotMakerFeeRate = 0.005;
const spotTakerFeeRate = 0.009;


const COINBASE_PRODUCT_IDS = COINBASE_SPOT_PRODUCT_IDS;

const emptyPositions = Object.fromEntries(
  CRYPTO_ASSETS.map(({ symbol }) => [symbol, 0])
) as Record<AssetSymbol, number>;

function buildTradePriceActionContext(history: any[], openedAt?: string) {
  if (!openedAt || history.length < 10) return null;

  const entryTime = new Date(openedAt).getTime();
  const before = history.filter(c => Number(c.time) <= entryTime).slice(-30);
  if (before.length < 10) return null;

  let directionChanges = 0;
  for (let i = 2; i < before.length; i++) {
    const prev = Number(before[i - 1].close) - Number(before[i - 2].close);
    const curr = Number(before[i].close) - Number(before[i - 1].close);
    if (prev && curr && Math.sign(prev) !== Math.sign(curr)) directionChanges++;
  }

  return {
    candlesAnalyzed: before.length,
    directionChanges,
    repeatedSwings: directionChanges >= 8,
  };
}

export default function SimulatorPage() {
  const { user, isLoaded } = useUser();

  if (!isLoaded) return null;

  return (
    <SimulatorPageContent key={user?.id ?? "guest"} />
  );
}

function SimulatorPageContent() {
  const { user, isSignedIn } = useUser();
  const { openSignIn } = useClerk();

  const [subscriptionStatus, setSubscriptionStatus] = useState<{
    userId: string;
    isPaid: boolean;
  } | null>(null);

  const isPaid =
    !!isSignedIn &&
    !!user?.id &&
    subscriptionStatus?.userId === user.id &&
    subscriptionStatus.isPaid;

  const subscriptionLoaded =
    isSignedIn === false ||
    (!!user?.id && subscriptionStatus?.userId === user.id);

useEffect(() => {
  setSubscriptionStatus(null);

  if (!isSignedIn || !user?.id) return;

  const accountId = user.id;
  const controller = new AbortController();

  fetch("/api/subscription/status", {
    signal: controller.signal,
    cache: "no-store",
  })
    .then((res) => {
      if (!res.ok) throw new Error("Subscription check failed");
      return res.json();
    })
    .then((data) => {
      if (controller.signal.aborted) return;

      setSubscriptionStatus({
        userId: accountId,
        isPaid: data.isPaid === true,
      });
    })
    .catch(() => {
      if (controller.signal.aborted) return;

      setSubscriptionStatus({
        userId: accountId,
        isPaid: false,
      });
    });

  return () => controller.abort();
}, [isSignedIn, user?.id]);

function requireSignIn() {
  if (user) {
    if (!subscriptionLoaded || !sessionLoaded || (isPaid && !portfolioLoaded)) {
      setMessage("Please wait for your practice account to finish loading.");
      return false;
    }

    return true;
  }

  const currentPage =
    window.location.pathname +
    window.location.search +
    window.location.hash;

  openSignIn({
    forceRedirectUrl: currentPage,
  });

  return false;
}


useEffect(() => {
  window.scrollTo(0, 0);
}, []);

  const [marketMode, setMarketMode] =
  useState<"SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS">("SPOT");
  const [showSimulatorGaby, setShowSimulatorGaby] = useState(false);

  const [experimentMessages, setExperimentMessages] = useState<
    {
      role: "user" | "assistant";
      content: string;
    }[]
  >([]);



const [infoPanelContent, setInfoPanelContent] =
  useState<InfoPanelContent | null>(null);

function closeInfoPanel() {
  setInfoPanelContent(null);

  requestAnimationFrame(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  });
}

const infoPanelRef = useRef<HTMLDivElement | null>(null);
const mobileGabyRef = useRef<HTMLDivElement | null>(null);

useEffect(() => {
  if (!infoPanelContent) return;

  requestAnimationFrame(() => {
    const top =
      (infoPanelRef.current?.getBoundingClientRect().top ?? 0) +
      window.scrollY -
      65;

    window.scrollTo({
      top,
      behavior: "smooth",
    });
  });
}, [infoPanelContent]);

function scrollToMobileGaby() {
  if (window.innerWidth >= 1280) return;

  requestAnimationFrame(() => {
    mobileGabyRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
}

function openSimulatorGaby() {
  if (showSimulatorGaby) {
    scrollToMobileGaby();
    return;
  }

  setShowSimulatorGaby(true);
}

useEffect(() => {
  if (showSimulatorGaby) {
    scrollToMobileGaby();
  }
}, [showSimulatorGaby]);

  const [showGabyHint, setShowGabyHint] = useState(true);
  const [gabyChartHighlights, setGabyChartHighlights] =
  useState<GabyChartHighlight[]>([]);
  const [pinnedGabyChartHighlights, setPinnedGabyChartHighlights] =
  useState<GabyChartHighlight[]>([]);
   const [gabyScenarioArrows, setGabyScenarioArrows] =
   useState<GabyChartHighlight[]>([]);
   const [gabyAreaHighlights, setGabyAreaHighlights] =
   useState<GabyChartHighlight[]>([]);

const [removedGabyHighlightState, setRemovedGabyHighlightState] =
  useState<{
    chartKey: string;
    ids: string[];
  }>({
    chartKey: "",
    ids: [],
  });

const [gabyDynamicDrawingState, setGabyDynamicDrawingState] =
  useState<{
    chartKey: string;
    highlights: Extract<
      GabyChartHighlight,
      { type: "DYNAMIC" }
    >[];
  }>({
    chartKey: "",
    highlights: [],
  });


type GabyAnnotationKey =
  | "SUPPORT"
  | "RESISTANCE"
  | "TRENDLINE";

const [gabyAnnotations, setGabyAnnotations] =
  useState<GabyAnnotationKey[]>([]);


const [pinnedLoaded, setPinnedLoaded] =
  useState(false);

useEffect(() => {


  const savedHighlights = localStorage.getItem(
    "tradenestx-pinned-gaby-chart-highlights"
  );

  if (savedHighlights) {
    setPinnedGabyChartHighlights(
      JSON.parse(savedHighlights)
    );
  }

  setPinnedLoaded(true);
}, []);



useEffect(() => {
  if (!pinnedLoaded) return;

  localStorage.setItem(
    "tradenestx-pinned-gaby-chart-highlights",
    JSON.stringify(pinnedGabyChartHighlights)
  );
}, [
  pinnedGabyChartHighlights,
  pinnedLoaded,
]);

  const [gabyAnnotationCount, setGabyAnnotationCount] =
  useState(1);

 const [gabyAnnotationIndex, setGabyAnnotationIndex] =
  useState(0); 

  const [tourStep, setTourStep] = useState<number | null>(null);
  const [showMarketMenu, setShowMarketMenu] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState<AssetSymbol>("BTC");
  const [selectedStock, setSelectedStock] = useState<StockSymbol>("NVDA");
  const handleSelectSymbol = (symbol: SimulatorSymbol) => {
  if (marketMode === "STOCKS") setSelectedStock(symbol as StockSymbol);
  else setSelectedCoin(symbol as AssetSymbol);
};

const selectedSymbol = marketMode === "STOCKS" ? selectedStock : selectedCoin;

useEffect(() => {
  if (marketMode === "STOCKS") setSelectedStock("NVDA");
}, [marketMode]);

useEffect(() => {
  if (
    marketMode === "COINBASE_FUTURES" &&
    ["UNI", "ATOM", "OP", "ENS", "RENDER", "INJ", "ARB"].includes(selectedCoin)
  ) {
    setSelectedCoin("BTC");
  }
}, [marketMode, selectedCoin]);


  const [mobileView, setMobileViewState] = useState<"WATCHLIST" | "TRADE" | "ORDER">("WATCHLIST");

  const setMobileView = useCallback(
    (view: "WATCHLIST" | "TRADE" | "ORDER") => {
      if (window.innerWidth < 1280) {
        const currentView =
          window.history.state?.simulatorMobileView ?? "WATCHLIST";

        if (currentView !== view) {
          window.history.pushState(
            {
              ...window.history.state,
              simulatorMobileView: view,
            },
            "",
            window.location.href
          );
        }
      }

      setMobileViewState(view);
    },
    []
  );

  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      const view = event.state?.simulatorMobileView;

      if (view === "TRADE" || view === "ORDER") {
        setMobileViewState(view);
      } else {
        setMobileViewState("WATCHLIST");
      }
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const [selectedTimeframe, setSelectedTimeframe] = useState("1M");

const [selectedDrawingTools, setSelectedDrawingTools] = useState<string[]>([]);

const handleDrawingToolsChange = useCallback((tools: string[]) => {
  setSelectedDrawingTools((previous) => {
    const newlySelected = tools.find(
      (tool) => !previous.includes(tool)
    );

    return newlySelected ? [newlySelected] : [];
  });
}, []);

useEffect(() => {
  setGabyScenarioArrows((prev) =>
    prev.length === 0 ? prev : []
  );

  setGabyAreaHighlights((prev) =>
    prev.length === 0 ? prev : []
  );
}, [marketMode, selectedSymbol, selectedTimeframe]);

const [detectedTrendline, setDetectedTrendline] =
  useState<DetectedTrendline | null>(null);  

  const [indicatorPanel, setIndicatorPanel] =
  useState<"VOLUME" | "RSI">("VOLUME");
  const [activeBottomTab, setActiveBottomTab] = useState<"POSITIONS" | "HISTORY" | "ORDERS">("POSITIONS");
const [selectedCandleDate, setSelectedCandleDate] = useState<string>("Hover a candle");
  const [searchTerm, setSearchTerm] = useState("");
const [prices, setPrices] = useState<
  Partial<Record<AssetSymbol, number>>
>({});

const [priceChanges24h, setPriceChanges24h] = useState<
  Partial<Record<AssetSymbol, number | null>>
>({});

const [priceHighs24h, setPriceHighs24h] = useState<
  Partial<Record<AssetSymbol, number | null>>
>({});

const [priceLows24h, setPriceLows24h] = useState<
  Partial<Record<AssetSymbol, number | null>>
>({});

const { topOfBook, setTopOfBook } = useCoinbaseFuturesTopOfBook();

const [previousPrices, setPreviousPrices] = useState<
  Partial<Record<AssetSymbol, number>>
>({});
  const [history, setHistory] = useState<PricePoint[]>([]);
  const [candlesReadyFor, setCandlesReadyFor] = useState("");
const [timeframeStructures, setTimeframeStructures] =
  useState<Record<string, any>>({});
const marketIntelligence = useMemo(
  () =>
    history.length > 20
      ? getMarketIntelligence(history)
      : null,
  [history]
);

const dynamicChartKey = JSON.stringify([
  marketMode,
  selectedSymbol,
  selectedTimeframe,
]);

const liveTrendlineId = `trendline-${dynamicChartKey}`;

const gabyDynamicHighlights = useMemo(
  () =>
    gabyDynamicDrawingState.chartKey === dynamicChartKey
      ? gabyDynamicDrawingState.highlights
      : [],
  [gabyDynamicDrawingState, dynamicChartKey]
);

const activePinnedGabyChartHighlights = useMemo(
  () =>
    pinnedGabyChartHighlights.filter(
      (highlight) =>
        highlight.chartKey === dynamicChartKey
    ),
  [pinnedGabyChartHighlights, dynamicChartKey]
);

useEffect(() => {
  const removedIds = new Set(
    removedGabyHighlightState.chartKey === dynamicChartKey
      ? removedGabyHighlightState.ids
      : []
  );

  const highlights: GabyChartHighlight[] = [
    ...activePinnedGabyChartHighlights,
    ...gabyScenarioArrows,
    ...gabyAreaHighlights,
    ...gabyDynamicHighlights,
  ];

  gabyScenarioArrows.forEach((arrow) => {
    if (arrow.type !== "SCENARIO_ARROW") return;

    const levels =
      arrow.direction === "DOWN"
        ? marketIntelligence?.supportLevels
        : marketIntelligence?.resistanceLevels;

    if (!levels) return;

    [arrow.startPrice, arrow.targetPrice].forEach((price, index) => {
      const zone = levels.find(
        (level) =>
          price >= level.low - 0.01 &&
          price <= level.high + 0.01
      );

      if (!zone) return;

      highlights.push({
        id: `gaby-scenario-zone-${index}`,
        type: arrow.direction === "DOWN" ? "SUPPORT" : "RESISTANCE",
        low: zone.low,
        high: zone.high,
      });
    });
  });

  if (
    gabyAnnotations.includes("TRENDLINE") &&
    detectedTrendline &&
    history.length > 0 &&
    candlesReadyFor ===
      `${marketMode}-${selectedSymbol}-${selectedTimeframe}`
  ) {
    const latestTime = Number(history.at(-1)?.time);

    const extendLine = (line: typeof detectedTrendline.upper) => {
      const start = Number(line.startTime);
      const end = Number(line.endTime);

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        !Number.isFinite(latestTime) ||
        start <= 0 ||
        end <= start ||
        latestTime < end
      ) {
        return null;
      }

      const slope =
        (line.endPrice - line.startPrice) / (end - start);

      const endPrice =
        line.endPrice + slope * (latestTime - end);

      if (!Number.isFinite(endPrice) || endPrice <= 0) {
        return null;
      }

      return {
        ...line,
        endTime: latestTime,
        endPrice,
      };
    };

    const upper = extendLine(detectedTrendline.upper);
    const lower = extendLine(detectedTrendline.lower);

    if (upper && lower) {
      highlights.push({
        id: liveTrendlineId,
        type: "TRENDLINE",
        direction: detectedTrendline.direction,
        upper,
        lower,
      });
    }
  }

const supports =
  marketIntelligence?.supportLevels?.slice(
    gabyAnnotationIndex,
    gabyAnnotationIndex + gabyAnnotationCount
  ) ?? [];

const resistances =
  marketIntelligence?.resistanceLevels?.slice(
    gabyAnnotationIndex,
    gabyAnnotationIndex + gabyAnnotationCount
  ) ?? [];

  if (gabyAnnotations.includes("SUPPORT")) {
    supports.forEach((zone: any, index: number) => {
      const id = `support-${selectedSymbol}-${selectedTimeframe}-${index}`;

      if (removedIds.has(id)) return;

      highlights.push({
        id,
        type: "SUPPORT",
        low: zone.low,
        high: zone.high,
      });

      const supportLevel = (zone.low + zone.high) / 2;

      getRejectionCandles(history, supportLevel, "SUPPORT").forEach(
        (candle, candleIndex) => {
          highlights.push({
            id: `support-candle-${selectedSymbol}-${selectedTimeframe}-${index}-${candleIndex}`,
            type: "CANDLE",
            time: Number(candle.time),
            high: candle.high,
            low: candle.low,
            reason: "Support defense",
          });
        }
      );
    });
  }

  if (gabyAnnotations.includes("RESISTANCE")) {
    resistances.forEach((zone: any, index: number) => {
      const id = `resistance-${selectedSymbol}-${selectedTimeframe}-${index}`;

      if (removedIds.has(id)) return;

      highlights.push({
        id,
        type: "RESISTANCE",
        low: zone.low,
        high: zone.high,
      });

      const resistanceLevel = (zone.low + zone.high) / 2;

      getRejectionCandles(history, resistanceLevel, "RESISTANCE").forEach(
        (candle, candleIndex) => {
          highlights.push({
            id: `resistance-candle-${selectedSymbol}-${selectedTimeframe}-${index}-${candleIndex}`,
            type: "CANDLE",
            time: Number(candle.time),
            high: candle.high,
            low: candle.low,
            reason: "Resistance rejection",
          });
        }
      );
    });
  }


  const visibleHighlights = highlights.filter(
    (highlight) => !removedIds.has(highlight.id)
  );

  setGabyChartHighlights((prev) => {
    if (JSON.stringify(prev) === JSON.stringify(visibleHighlights)) {
      return prev;
    }

    return visibleHighlights;
  });
}, [
  removedGabyHighlightState,
  dynamicChartKey,
  gabyAnnotations,
  gabyAnnotationCount,
  gabyAnnotationIndex,
  activePinnedGabyChartHighlights,
  gabyScenarioArrows,
  gabyAreaHighlights,
  gabyDynamicHighlights,
  marketIntelligence?.supportLevels,
  marketIntelligence?.resistanceLevels,
  detectedTrendline,
  liveTrendlineId,
  history,
  candlesReadyFor,
  marketMode,
  selectedSymbol,
  selectedTimeframe,
]);

const marketAnalysisSummary =
  marketIntelligence
    ? buildMarketAnalysisSummary(
        marketIntelligence,
        selectedTimeframe,
        selectedSymbol
      )
    : "";

const multiTimeframeAnalysis =
  getMultiTimeframeAnalysis(
    timeframeStructures,
    selectedTimeframe
  );

const movingAverageAnalysis =
  history.length >= 99
    ? getMovingAverageAnalysis(history)
    : null;

const structureAnalysis =
  history.length > 20
    ? getStructureAnalysis(history)
    : null;

const [positions, setPositions] =
  useState<Record<AssetSymbol, number>>(emptyPositions);

const [averagePrices, setAveragePrices] =
  useState<Record<AssetSymbol, number>>(emptyPositions);

const [spotPositionFacts, setSpotPositionFacts] =
  useState<
    Partial<
      Record<
        AssetSymbol,
        {
          entryPrice: number;
          breakEvenPrice: number;
          requiredPriceMove: number;
          requiredMovePercent: number;
          entryFee: number;
          estimatedExitFee: number;
          estimatedRoundTripFees: number;
        }
      >
    >
  >({});

// ADD EVERYTHING BELOW
const [spotPositionManagement, setSpotPositionManagement] =
  useState<
    Partial<
      Record<
        AssetSymbol,
{
  openedAt: string;
  tradeContext?: any;

  highestUnrealizedPnl: number;
  lowestUnrealizedPnl: number;

  highestUnrealizedPercent: number;
  lowestUnrealizedPercent: number;
}
      >
    >
  >({});
// STOP ADDING HERE

const [spotRiskSettings, setSpotRiskSettings] = useState<
  Partial<
    Record<
      AssetSymbol,
      {
        takeProfit: number | null;
        stopLoss: number | null;
      }
    >
  >
>({});

  const [balance, setBalance] = useState(startingBalance);
  const [portfolioLoaded, setPortfolioLoaded] = useState(false);

useEffect(() => {
  function startTour() {
    setShowSimulatorGaby(false);
    setTourStep(1);
  }

  window.addEventListener("startSimulatorTour", startTour);

  return () => {
    window.removeEventListener("startSimulatorTour", startTour);
  };
}, []);

useEffect(() => {
  const timer = setTimeout(() => {
    setShowGabyHint(false);
  }, 8000);

  return () => clearTimeout(timer);
}, []);

useEffect(() => {
  if (!user?.id || !subscriptionLoaded || !isPaid) return;

  const accountId = user.id;

  const savedSession = localStorage.getItem(
    `tradenestx-simulator-session-${accountId}`
  );

  if (savedSession) {
    setPortfolioLoaded(true);
    return;
  }

  const controller = new AbortController();

  async function loadPortfolio() {
    try {
      const response = await fetch("/api/simulator-portfolio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          action: "GET_PORTFOLIO",
          expectedUserId: accountId,
        }),
      });

      if (!response.ok) {
        throw new Error("Portfolio loading failed");
      }

      const result = await response.json();

      if (controller.signal.aborted) return;

      const data = result.portfolio;

      if (!data) {
        setPortfolioLoaded(true);
        return;
      }

      if (typeof data.balance === "number") {
        setBalance(data.balance);
      }

      if (data.positions) setPositions({ ...emptyPositions, ...data.positions });
      if (data.averagePrices) setAveragePrices({ ...emptyPositions, ...data.averagePrices });
      if (data.spotPositionFacts) {
        setSpotPositionFacts(data.spotPositionFacts);
      }

      setPortfolioLoaded(true);
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Failed to load portfolio:", error);
      setMessage("Unable to load your portfolio. Please refresh the page.");
    }
  }

  loadPortfolio();

  return () => controller.abort();
}, [user?.id, subscriptionLoaded, isPaid]);

useEffect(() => {
  if (!user?.id || !subscriptionLoaded || !isPaid) return;

  const accountId = user.id;
  const controller = new AbortController();

  async function loadTrades() {
    try {
      const response = await fetch("/api/simulator-trades", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          action: "GET_TRADES",
          expectedUserId: accountId,
        }),
      });

      if (!response.ok) {
        throw new Error("Trade history loading failed");
      }

      const result = await response.json();

      if (controller.signal.aborted) return;

      const loadedTrades = result.trades;

      setTrades((prev) => {
        const merged = [...prev];

        loadedTrades.forEach((loaded: any) => {
          const exists = merged.some(
            (trade: any) =>
              (trade.tradeId &&
                loaded.tradeId &&
                trade.tradeId === loaded.tradeId) ||
              (trade.snapshotId &&
                loaded.snapshotId &&
                trade.snapshotId === loaded.snapshotId)
          );

          if (!exists) merged.push(loaded as any);
        });

        return merged;
      });
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Failed to load trade history:", error);
    }
  }

  loadTrades();

  return () => controller.abort();
}, [user?.id, subscriptionLoaded, isPaid]);

useEffect(() => {
  if (!subscriptionLoaded) return;

  if (!user?.id || !isPaid) {
    setTradeReviewsLoaded(true);
    return;
  }

  const accountId = user.id;
  const controller = new AbortController();

  setTradeReviewsLoaded(false);

  async function loadTradeReviews() {
    try {
      const response = await fetch("/api/simulator-trade-reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          action: "GET_REVIEWS",
          expectedUserId: accountId,
        }),
      });

      if (!response.ok) {
        throw new Error("Trade reviews loading failed");
      }

      const result = await response.json();

      if (controller.signal.aborted) return;

      setTradeReviews(result.reviews);
      setTradeReviewsLoaded(true);
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Failed to load trade reviews:", error);
    }
  }

  loadTradeReviews();

  return () => controller.abort();
}, [user?.id, subscriptionLoaded, isPaid]);

  const [message, setMessage] = useState("");
  const [showResetModal, setShowResetModal] = useState(false);
const [tradeAmount, setTradeAmount] = useState<number | "">("");
const [offshoreTradeAmount, setOffshoreTradeAmount] =
  useState<number | "">("");
const [stockTradeAmount, setStockTradeAmount] =
  useState<number | "">("");
const [coinbaseContracts, setCoinbaseContracts] =
  useState<number | "">("");
const [now, setNow] = useState<Date | null>(null);
const [takeProfit, setTakeProfit] = useState<number | "">("");
const [stopLoss, setStopLoss] = useState<number | "">("");
const [orderType, setOrderType] = useState<"MARKET" | "LIMIT">("MARKET");

const [coinbaseMarginSnapshot, setCoinbaseMarginSnapshot] =
  useState<{
    receivedAt: number;
    rates: Partial<Record<AssetSymbol, CoinbaseFuturesMarginRates>>;
    referencePrices: Partial<Record<AssetSymbol, number>>;
  } | null>(null);
const [offshoreLeverage, setOffshoreLeverage] = useState(1);

useEffect(() => {
  setTradeAmount("");
  setOffshoreTradeAmount("");
  setCoinbaseContracts("");
  setStockTradeAmount("");
  setTakeProfit("");
  setStopLoss("");
  setLimitPrice("");
}, [marketMode]);



useEffect(() => {
  if (!now) return;

  let marginDifference = 0;
  const updates = new Map<string, any>();

  for (const position of futuresPositions) {
    if (
      position.marketMode !== "COINBASE_FUTURES" ||
      !position.id ||
      (position.side !== "LONG" && position.side !== "SHORT")
    ) {
      continue;
    }

    const marginDetails = getCoinbaseFuturesLiveMarginDetails(
      getFreshCoinbaseMarginRates(position.coin as AssetSymbol),
      position.side,
      position.positionSize,
      now
    );

    if (!marginDetails) continue;

    const liquidationPrice = getCoinbaseFuturesLiquidationPrice(
      position.side,
      position.entryPrice,
      marginDetails.marginRate
    );

    if (
      position.marginSession === marginDetails.session &&
      Math.abs(position.margin - marginDetails.marginRequired) < 0.00000001 &&
      Math.abs(position.leverage - marginDetails.effectiveLeverage) < 0.00000001 &&
      position.liquidationPrice === liquidationPrice
    ) {
      continue;
    }

    marginDifference +=
      marginDetails.marginRequired - position.margin;

    updates.set(position.id, {
      ...position,
      margin: marginDetails.marginRequired,
      leverage: marginDetails.effectiveLeverage,
      selectedLeverage: marginDetails.effectiveLeverage,
      marginSession: marginDetails.session,
      liquidationPrice,
    });
  }

  if (updates.size === 0) return;

  setFuturesPositions((previous) =>
    previous.map((position) =>
      updates.get(position.id) ?? position
    )
  );

  if (marginDifference !== 0) {
    setBalance((previous) => previous - marginDifference);
    setMarginUsed((previous) => previous + marginDifference);

    if (marginDifference > 0 && balance < marginDifference) {
      setMessage("Coinbase margin requirement exceeds available balance.");
    }
  }
}, [now, coinbaseMarginSnapshot]);

const [showLeverageMenu, setShowLeverageMenu] = useState(false);
const [positionType, setPositionType] = useState<"LONG" | "SHORT">("LONG");
const [marginUsed, setMarginUsed] = useState(0);
const [futuresPositions, setFuturesPositions] = useState<any[]>([]);



const [futuresPositionManagement, setFuturesPositionManagement] =
  useState<
    Record<
      string,
{
  openedAt: string;

  highestUnrealizedPnl: number;
  lowestUnrealizedPnl: number;

  highestUnrealizedPercent: number;
  lowestUnrealizedPercent: number;

  maintenanceMargin?: number;
  marginBalance?: number;
  marginRatio?: number;

  marginHealth?: number;

  marginStatus?:
    | "SAFE"
    | "CAUTION"
    | "MARGIN_CALL"
    | "LIQUIDATION_DANGER";
}
    >
  >({});

const [futuresHistory, setFuturesHistory] = useState<any[]>([]);
const [tradeReviews, setTradeReviews] = useState<any[]>([]);
const [tradeReviewsLoaded, setTradeReviewsLoaded] = useState(false);

const [limitPrice, setLimitPrice] = useState<number | "">("");
const [pendingLimitOrder, setPendingLimitOrder] = useState<{
  coin: AssetSymbol;
  amount: number;
  limitPrice: number;
  side: "BUY" | "SELL" | "LONG" | "SHORT";
  mode: "SPOT" | "FUTURES";
  leverage?: number;
} | null>(null);
const [pendingFuturesLimitOrder, setPendingFuturesLimitOrder] = useState<{
  coin: AssetSymbol;
  amount: number;
  limitPrice: number;
  side: "LONG" | "SHORT";
  mode: "FUTURES" | "COINBASE_FUTURES";
  leverage?: number;
  contractSize?: number;
  positionSize?: number;
} | null>(null);

const [pendingCoinbaseFuturesLimitOrder, setPendingCoinbaseFuturesLimitOrder] =
  useState<{
    coin: AssetSymbol;
    amount: number;
    limitPrice: number;
    side: "LONG" | "SHORT";
    mode: "COINBASE_FUTURES";
    leverage?: number;
    contractSize?: number;
    positionSize?: number;
    placedAt?: number;
    stopLoss?: number | "";
    takeProfit?: number | "";
  } | null>(null);

const coinbasePendingFillRef =
  useRef<typeof pendingCoinbaseFuturesLimitOrder>(null);

const [trades, setTrades] = useState<Trade[]>([]);
const [sessionLoaded, setSessionLoaded] = useState(false);
  const [simulatorReady, setSimulatorReady] = useState(false);

const {
  stockPrices,
  previousStockPrices,
  stockMarketOpen,
  stockNextOpen,
  updateStockPrices,
} = useStockMarket({
  enabled: marketMode === "STOCKS",
  simulatorReady,
  selectedStock,
  selectedTimeframe,
  setHistory,
});

const currentPrice = marketMode === "STOCKS"
  ? stockPrices[selectedStock]
  : prices[selectedCoin];

const stockHistoryRef = useRef<any[]>([]);

const {
  normalizedTradeReviews,
  traderDevelopmentEngines,
  registerStockReview,
} = useTraderDevelopment({
  tradeReviews,
  setTradeReviews,
  tradeReviewsLoaded,
  userId: user?.id ?? null,
  userName: user?.firstName || "Trader",

  onReportRequired: () => {
    setInfoPanelContent({
      type: "TRADER_REPORT",
      title: "Trader Development Report",
      subtitle: "Spot • Futures • Stocks",
      description:
        "Verified performance across your completed simulator trades.",
      data: {
        engines: traderDevelopmentEngines,
        reviews: normalizedTradeReviews,
        trades,
        futuresHistory,
        stockHistory: stockHistoryRef.current,
      },
    });
  },
});

const {
  stockPositions,
  stockAveragePrices,
  stockHistory,
  buyStock,
  sellStock,
  closeStockPosition,
  restoreStockTrading,
  resetStockTrading,

} = useStockTrading({
  selectedStock,
  currentPrice,
  stockMarketOpen,
  balance,
  tradeAmount: stockTradeAmount,
  requireSignIn,
  setBalance,
  setTradeAmount: setStockTradeAmount,
  setMessage,
getStockTradeContext: () => buildTradeContext(),
onStockClose: registerStockReview,
});

stockHistoryRef.current = stockHistory;

useEffect(() => {
  if (!subscriptionLoaded) return;

if (!isPaid || !user?.id) {
  setSessionLoaded(true);
  setSimulatorReady(true);
  return;
}

  if (!portfolioLoaded) return;

  const saved = localStorage.getItem(`tradenestx-simulator-session-${user?.id}`);

  if (!saved) {
    setSessionLoaded(true);
    setSimulatorReady(true);
    return;
  }

  const data = JSON.parse(saved);

  if (data.balance !== undefined) setBalance(data.balance);
  if (data.positions) setPositions({ ...emptyPositions, ...data.positions });
  if (data.averagePrices) setAveragePrices({ ...emptyPositions, ...data.averagePrices });

if (data.stockPositions || data.stockAveragePrices || data.stockHistory) {
  restoreStockTrading({
    positions: data.stockPositions,
    averagePrices: data.stockAveragePrices,
    history: data.stockHistory,
  });
}

  if (data.spotPositionManagement) setSpotPositionManagement(data.spotPositionManagement);
if (data.spotPositionFacts) setSpotPositionFacts(data.spotPositionFacts);
  if (data.trades) setTrades(data.trades);
  if (data.marginUsed !== undefined) setMarginUsed(data.marginUsed);
  if (data.futuresPositions) setFuturesPositions(data.futuresPositions);
  if (data.futuresPositionManagement) setFuturesPositionManagement(data.futuresPositionManagement);
  if (data.futuresHistory) setFuturesHistory(data.futuresHistory);
if (data.pendingLimitOrder) setPendingLimitOrder(data.pendingLimitOrder);
if (data.pendingFuturesLimitOrder) setPendingFuturesLimitOrder(data.pendingFuturesLimitOrder);
if (data.pendingCoinbaseFuturesLimitOrder)
  setPendingCoinbaseFuturesLimitOrder(data.pendingCoinbaseFuturesLimitOrder);
if (data.tradeAmount !== undefined) setTradeAmount(data.tradeAmount);
if (data.offshoreTradeAmount !== undefined)
  setOffshoreTradeAmount(data.offshoreTradeAmount);
if (data.coinbaseContracts !== undefined) setCoinbaseContracts(data.coinbaseContracts);
if (data.offshoreLeverage) setOffshoreLeverage(data.offshoreLeverage);
  if (data.takeProfit !== undefined) setTakeProfit(data.takeProfit);
  if (data.stopLoss !== undefined) setStopLoss(data.stopLoss);
  if (data.limitPrice !== undefined) setLimitPrice(data.limitPrice);
  if (data.orderType) setOrderType(data.orderType);
  if (data.marketMode) setMarketMode(data.marketMode);
  if (data.selectedTimeframe) setSelectedTimeframe(data.selectedTimeframe);
  if (data.activeBottomTab) setActiveBottomTab(data.activeBottomTab);

  setSessionLoaded(true);
  setSimulatorReady(true);
}, [subscriptionLoaded, isPaid, user?.id, portfolioLoaded]);

useEffect(() => {
  if (!sessionLoaded || !subscriptionLoaded || !isPaid || !user?.id) return;

  localStorage.setItem(
    `tradenestx-simulator-session-${user?.id}`,
JSON.stringify({
  balance,
  positions,
  averagePrices,
  stockPositions,
  stockAveragePrices,
  stockHistory,
spotPositionManagement,
spotPositionFacts,
trades,
      marginUsed,
futuresPositions,
futuresPositionManagement,
futuresHistory,
pendingLimitOrder,
pendingFuturesLimitOrder,
pendingCoinbaseFuturesLimitOrder,
tradeAmount,
offshoreTradeAmount,
coinbaseContracts,
offshoreLeverage,
takeProfit,
stopLoss,
limitPrice,
orderType,
marketMode,
selectedTimeframe,
activeBottomTab,
    })
  );
}, [
  balance,
  positions,
  averagePrices,
  stockPositions,
  stockAveragePrices,
  stockHistory,
spotPositionManagement,
spotPositionFacts,
trades,
  marginUsed,
futuresPositions,
futuresPositionManagement,
futuresHistory,
pendingLimitOrder,
pendingFuturesLimitOrder,
pendingCoinbaseFuturesLimitOrder,
tradeAmount,
offshoreTradeAmount,
coinbaseContracts,
offshoreLeverage,
takeProfit,
stopLoss,
  limitPrice,
  orderType,
marketMode,
selectedTimeframe,
activeBottomTab,
sessionLoaded,
subscriptionLoaded,
isPaid,
user?.id,
]);

useEffect(() => {
  setSpotPositionManagement((prev) => {
    let changed = false;
    const updated = { ...prev };

    Object.entries(positions).forEach(([coin, qty]) => {
      const asset = coin as AssetSymbol;
      const quantity = Number(qty);

      if (quantity <= 0) return;

      const current = prices[asset];
      const avgEntry = averagePrices[asset];
      const management = updated[asset];

      if (!current || !avgEntry || !management) return;

      const unrealizedPnl =
        (current - avgEntry) * quantity;

      const positionValue =
        avgEntry * quantity;

      const unrealizedPercent =
        positionValue > 0
          ? (unrealizedPnl / positionValue) * 100
          : 0;

      const nextHighestPnl = Math.max(
        management.highestUnrealizedPnl,
        unrealizedPnl
      );

      const nextLowestPnl = Math.min(
        management.lowestUnrealizedPnl,
        unrealizedPnl
      );

      const nextHighestPercent = Math.max(
        management.highestUnrealizedPercent,
        unrealizedPercent
      );

      const nextLowestPercent = Math.min(
        management.lowestUnrealizedPercent,
        unrealizedPercent
      );

      if (
        nextHighestPnl !== management.highestUnrealizedPnl ||
        nextLowestPnl !== management.lowestUnrealizedPnl ||
        nextHighestPercent !== management.highestUnrealizedPercent ||
        nextLowestPercent !== management.lowestUnrealizedPercent
      ) {
        changed = true;

        updated[asset] = {
          ...management,
          highestUnrealizedPnl: nextHighestPnl,
          lowestUnrealizedPnl: nextLowestPnl,
          highestUnrealizedPercent: nextHighestPercent,
          lowestUnrealizedPercent: nextLowestPercent,
        };
      }
    });

    return changed ? updated : prev;
  });
}, [prices, positions, averagePrices]);

useEffect(() => {
  setFuturesPositionManagement((prev) => {
    let changed = false;
    const updated = { ...prev };

futuresPositions.forEach((position) => {
  if (!position.id) return;

  const positionMarketMode = position.marketMode ?? "FUTURES";
  if (positionMarketMode !== marketMode) return;

  const current = prices[position.coin as AssetSymbol];
      const management = updated[position.id];

      if (!current || !management) return;

      const unrealizedPnl =
        position.side === "LONG"
          ? (current - position.entryPrice) * position.quantity
          : (position.entryPrice - current) * position.quantity;

const maintenanceMarginRate = 0.005;

const maintenanceMargin =
  position.positionSize * maintenanceMarginRate;

const marginBalance =
  position.margin + unrealizedPnl;

const marginRatio =
  marginBalance > 0
    ? (maintenanceMargin / marginBalance) * 100
    : 100;

const marginHealth =
  Math.max(
    0,
    Math.min(
      100,
      (marginBalance / position.margin) * 100
    )
  );

let marginStatus:
  | "SAFE"
  | "CAUTION"
  | "MARGIN_CALL"
  | "LIQUIDATION_DANGER" = "SAFE";

if (marginHealth <= 10) {
  marginStatus = "LIQUIDATION_DANGER";
} else if (marginHealth <= 25) {
  marginStatus = "MARGIN_CALL";
} else if (marginHealth <= 50) {
  marginStatus = "CAUTION";
}

      const unrealizedPercent =
        position.entryPrice > 0
          ? position.side === "LONG"
            ? ((current - position.entryPrice) / position.entryPrice) * 100
            : ((position.entryPrice - current) / position.entryPrice) * 100
          : 0;

      const nextHighestPnl = Math.max(
        management.highestUnrealizedPnl,
        unrealizedPnl
      );

      const nextLowestPnl = Math.min(
        management.lowestUnrealizedPnl,
        unrealizedPnl
      );

      const nextHighestPercent = Math.max(
        management.highestUnrealizedPercent,
        unrealizedPercent
      );

      const nextLowestPercent = Math.min(
        management.lowestUnrealizedPercent,
        unrealizedPercent
      );

      if (
        nextHighestPnl !== management.highestUnrealizedPnl ||
        nextLowestPnl !== management.lowestUnrealizedPnl ||
        nextHighestPercent !== management.highestUnrealizedPercent ||
        nextLowestPercent !== management.lowestUnrealizedPercent
      ) {
        changed = true;

updated[position.id] = {
  ...management,

  highestUnrealizedPnl: nextHighestPnl,
  lowestUnrealizedPnl: nextLowestPnl,

  highestUnrealizedPercent: nextHighestPercent,
  lowestUnrealizedPercent: nextLowestPercent,

maintenanceMargin,
marginBalance,
marginRatio,
marginHealth,
marginStatus,

};

      }
    });

    return changed ? updated : prev;
  });
}, [prices, futuresPositions]);


const priceLocation =
  marketIntelligence && currentPrice
    ? getPriceLocation(
        currentPrice,
        marketIntelligence.nearestSupport,
        marketIntelligence.nearestResistance
      )
    : null;

const currentEntryQuality =
  marketIntelligence && movingAverageAnalysis && currentPrice
    ? getEntryQuality(
        currentPrice,
        marketIntelligence.nearestSupport,
        marketIntelligence.nearestResistance,
        movingAverageAnalysis.direction
      )
    : null;
    


  const maintenanceBuffer = 0.005;

const estimatedLongLiquidation =
  currentPrice &&
  (marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") &&
offshoreLeverage > 1
  ? currentPrice * (1 - 1 / offshoreLeverage + maintenanceBuffer)
    : null;

const estimatedShortLiquidation =
  currentPrice &&
  (marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") &&
offshoreLeverage > 1
  ? currentPrice * (1 + 1 / offshoreLeverage - maintenanceBuffer)
    : null;

const chartRef = useRef<HTMLDivElement | null>(null);

const chartInstanceRef = useRef<any>(null);

const candleSeriesRef = useRef<any>(null);
const volumeSeriesRef = useRef<any>(null);
const rsiSeriesRef = useRef<any>(null);

const initialRangeKeyRef = useRef<string>("");

const loadedHistoryRef = useRef<{
  chartKey: string;
} | null>(null);

const indicatorPanelRef =
  useRef<"VOLUME" | "RSI">("VOLUME");

const ma7SeriesRef = useRef<any>(null);
const ma25SeriesRef = useRef<any>(null);
const ma99SeriesRef = useRef<any>(null);

const liquidationLinesRef = useRef<any[]>([]);
const entryLinesRef = useRef<any[]>([]);
const riskLinesRef = useRef<any[]>([]);

  const {
    manualHorizontalLines,
    horizontalLineDeletePosition,
    handleDeleteHorizontalLine,
    handleSaveHorizontalLineLabel,
    handleStartHorizontalLineLabelEdit,
    handleSetHorizontalLineLabelPosition,
  } = useHorizontalLineTool({
  chartInstanceRef,
  candleSeriesRef,
  selectedDrawingTools,
});

const {
  trendLinesRef,
  pendingTrendLinePointRef,
  trendLineDeletePosition,
  handleDeleteTrendLine,
  clearTrendLines,
} = useTrendLineTool({
  chartInstanceRef,
  candleSeriesRef,
  selectedDrawingTools,
  selectedTimeframe,
});

const {
  fibonacciDrawingsRef,
  pendingFibonacciPointRef,
  selectedFibonacciRef,
  fibonacciDeletePosition,
  handleDeleteFibonacci,
  clearFibonacciDrawings,

} = useFibonacciRetracementTool({
  chartInstanceRef,
  candleSeriesRef,
  selectedDrawingTools,
});

const {
  priceRangeDrawings,
  priceRangePreview,
  selectedPriceRangeRef,
  priceRangeDeletePosition,
  handleDeletePriceRange,
  handleDeletePriceRangeById,
  clearPriceRangeDrawings,
} = usePriceRangeMeasurementTool({
  chartInstanceRef,
  candleSeriesRef,
  selectedDrawingTools,
});

const previousChartAssetRef = useRef(`${marketMode}-${selectedSymbol}`);
useEffect(() => {
  const chartAsset = `${marketMode}-${selectedSymbol}`;

  if (previousChartAssetRef.current !== chartAsset) {
    clearFibonacciDrawings();
    clearTrendLines();
    clearPriceRangeDrawings();
    previousChartAssetRef.current = chartAsset;
  }
}, [marketMode, selectedSymbol]);

useEffect(() => {
  indicatorPanelRef.current = indicatorPanel;
}, [indicatorPanel]);

function getTimeframeMs(timeframe: string) {
  const map: Record<string, number> = {
    "1M": 60 * 1000,
    "5M": 5 * 60 * 1000,
    "15M": 15 * 60 * 1000,
    "30M": 30 * 60 * 1000,
    "1H": 60 * 60 * 1000,
    "2H": 2 * 60 * 60 * 1000,
    "4H": 4 * 60 * 60 * 1000,
    "6H": 6 * 60 * 60 * 1000,
    "1D": 24 * 60 * 60 * 1000,
    "1W": 7 * 24 * 60 * 60 * 1000,
    "1MO": 31 * 24 * 60 * 60 * 1000,
  };

  return map[timeframe] || 60 * 1000;
}

function getCurrentCandleStart(timeframe: string) {
  const now = Date.now();

  if (timeframe === "1MO") {
    const date = new Date(now);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  }

  if (timeframe === "1W") {
    const date = new Date(now);
    const day = (date.getUTCDay() + 6) % 7;

    return Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() - day
    );
  }

  const timeframeMs = getTimeframeMs(timeframe);

  return Math.floor(now / timeframeMs) * timeframeMs;
}

function applyCoinbaseMarginSnapshot(
  data: any[],
  receivedAt: number
) {
  const rates: Partial<
    Record<AssetSymbol, CoinbaseFuturesMarginRates>
  > = {};

  const referencePrices: Partial<Record<AssetSymbol, number>> = {};

  for (const item of data) {
    if (typeof item?.symbol !== "string") continue;

    const symbol = item.symbol.replace(
      /USDT$/,
      ""
    ) as AssetSymbol;

    if (
      Object.prototype.hasOwnProperty.call(
        COINBASE_FUTURES_PRODUCT_IDS,
        symbol
      ) &&
      isValidCoinbaseFuturesMarginRates(item.marginRates)
    ) {
      rates[symbol] = item.marginRates;

      if (
        typeof item.price === "number" &&
        Number.isFinite(item.price) &&
        item.price > 0
      ) {
        referencePrices[symbol] = item.price;
      }
    }
  }

  setCoinbaseMarginSnapshot((previous) =>
    previous && previous.receivedAt > receivedAt
      ? previous
      : { receivedAt, rates, referencePrices }
  );
}

function getFreshCoinbaseMarginRates(symbol: AssetSymbol) {
  if (
    !coinbaseMarginSnapshot ||
    Date.now() - coinbaseMarginSnapshot.receivedAt > 120_000
  ) {
    return null;
  }

  return coinbaseMarginSnapshot.rates[symbol] ?? null;
}

async function updatePrices() {
  try {
const priceUrl =
  marketMode === "COINBASE_FUTURES"
    ? "/api/futures-prices"
    : "/api/prices";

    const requestStartedAt = Date.now();
    const response = await fetch(priceUrl);
    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid price data");
    }

    if (priceUrl === "/api/futures-prices") {
      applyCoinbaseMarginSnapshot(data, requestStartedAt);
    }

    const changes24h = data.reduce(
      (
        acc: Partial<Record<AssetSymbol, number | null>>,
        item: any
      ) => {
        const symbol = item.symbol.replace(
          "USDT",
          ""
        ) as AssetSymbol;

        acc[symbol] =
          typeof item.change24h === "number" &&
          Number.isFinite(item.change24h)
            ? item.change24h
            : null;

        return acc;
      },
      {}
    );

    setPriceChanges24h(changes24h);

    const highs24h: Partial<Record<AssetSymbol, number | null>> = {};
    const lows24h: Partial<Record<AssetSymbol, number | null>> = {};

    data.forEach((item: any) => {
      const symbol = item.symbol.replace("USDT", "") as AssetSymbol;

      highs24h[symbol] =
        typeof item.high24h === "number" && Number.isFinite(item.high24h)
          ? item.high24h
          : null;

      lows24h[symbol] =
        typeof item.low24h === "number" && Number.isFinite(item.low24h)
          ? item.low24h
          : null;
    });

    setPriceHighs24h(highs24h);
    setPriceLows24h(lows24h);

    const realPrices = data.reduce(
      (
        acc: Partial<Record<AssetSymbol, number>>,
        item: any
      ) => {
        const symbol = item.symbol.replace(
          "USDT",
          ""
        ) as AssetSymbol;

        acc[symbol] = Number(item.price);

        return acc;
      },
      {}
    );



setPrices((prev) => {
  setPreviousPrices(prev);

  const updated = {
    ...prev,
    ...realPrices,
  } as Record<AssetSymbol, number>;



      setFuturesPositions((prevPositions) => {
        const liquidatedPositions =
 prevPositions.filter((position) => {
const positionMarketMode = position.marketMode ?? "FUTURES";

if (positionMarketMode !== marketMode) return false;

const current = updated[position.coin as AssetSymbol];

if (!current) return false;         
if (!position.liquidationPrice) return false;

return position.side === "LONG"
  ? current <= position.liquidationPrice
  : current >= position.liquidationPrice;
          });

if (liquidatedPositions.length > 0) {
  setMessage(
    "A futures position was liquidated."
  );

  setTakeProfit("");
  setStopLoss("");

liquidatedPositions.forEach((position) => {
  const index = prevPositions.findIndex(
    (p) =>
      p.coin === position.coin &&
      p.entryPrice === position.entryPrice
  );

  closeFuturesPosition({
    position,
    exitPrice: updated[position.coin as AssetSymbol],
    reason: "LIQUIDATION",
    index,
  });
});

        }

 return prevPositions.filter((position) => {
const positionMarketMode = position.marketMode ?? "FUTURES";

if (positionMarketMode !== marketMode) return true;

const current = updated[position.coin as AssetSymbol];

if (!current) return true;       
if (!position.liquidationPrice) return true;

return position.side === "LONG"
  ? current > position.liquidationPrice
  : current < position.liquidationPrice;
        });
      });

      return updated;
    });
  } catch (error) {
    console.error(
      "Price update failed:",
      error
    );
  }
}



const needsCoinbaseMarginData =
  marketMode === "COINBASE_FUTURES" ||
  futuresPositions.some(
    (position) => position.marketMode === "COINBASE_FUTURES"
  );

useEffect(() => {
  if (!needsCoinbaseMarginData) return;

  const controller = new AbortController();
  let refreshing = false;

  async function refreshCoinbaseMarginRates() {
    if (refreshing) return;
    refreshing = true;

    const receivedAt = Date.now();

    try {
      const response = await fetch("/api/futures-prices", {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Coinbase margin refresh failed");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid Coinbase margin data");
      }

      if (!controller.signal.aborted) {
        applyCoinbaseMarginSnapshot(data, receivedAt);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Coinbase margin refresh failed:", error);
      }
    } finally {
      refreshing = false;
    }
  }

  if (marketMode !== "COINBASE_FUTURES") {
    void refreshCoinbaseMarginRates();
  }

  const interval = setInterval(
    refreshCoinbaseMarginRates,
    60_000
  );

  return () => {
    clearInterval(interval);
    controller.abort();
  };
}, [needsCoinbaseMarginData, marketMode]);

  useEffect(() => {
    setNow(new Date());
    updatePrices();

const priceInterval =
  marketMode === "COINBASE_FUTURES"
    ? null
    : setInterval(updatePrices, 500);

    const clockInterval = setInterval(() => setNow(new Date()), 1000);

    return () => {
      if (priceInterval) clearInterval(priceInterval);
      clearInterval(clockInterval);
    };
  }, [marketMode, selectedCoin, selectedTimeframe, candlesReadyFor]);



useEffect(() => {
  if (!pendingLimitOrder) return;

  const current = prices[pendingLimitOrder.coin];
if (!current) return;
  if (pendingLimitOrder.mode === "SPOT") {
    if (
      pendingLimitOrder.side === "BUY" &&
      current <= pendingLimitOrder.limitPrice
    ) {
      const savedOrder = pendingLimitOrder;

      setSelectedCoin(savedOrder.coin);
      setTradeAmount(savedOrder.amount);
      setLimitPrice("");
      setPendingLimitOrder(null);

setTimeout(() => {
buyCoin(
  "LIMIT",
  savedOrder.coin,
  savedOrder.amount,
  current,
  true
);
  setMessage(`Limit BUY filled for ${savedOrder.coin}`);
}, 0);

    }

    if (
      pendingLimitOrder.side === "SELL" &&
      current >= pendingLimitOrder.limitPrice
    ) {
      const savedOrder = pendingLimitOrder;

      setSelectedCoin(savedOrder.coin);
      setLimitPrice("");
      setPendingLimitOrder(null);

setTimeout(() => {
  closeSpotPosition({
    coin: savedOrder.coin,
    quantity: positions[savedOrder.coin],
    currentPrice: current,
    reason: "MANUAL",
    exitFeeRate: spotMakerFeeRate,
  });

  setMessage(`Limit SELL filled for ${savedOrder.coin}`);
}, 0);

    }
  }


}, [prices]);

useEffect(() => {
  if (marketMode === "COINBASE_FUTURES") {
    const order = pendingCoinbaseFuturesLimitOrder;

    if (
      !order ||
      coinbasePendingFillRef.current === order ||
      !getFreshCoinbaseMarginRates(order.coin)
    ) {
      return;
    }

    const referencePrice =
      coinbaseMarginSnapshot &&
      coinbaseMarginSnapshot.receivedAt >= (order.placedAt ?? 0)
        ? coinbaseMarginSnapshot.referencePrices[order.coin]
        : undefined;

    const price =
      order.coin === selectedCoin
        ? (
            order.side === "LONG"
              ? topOfBook.bestAsk
              : topOfBook.bestBid
          ) ?? referencePrice
        : referencePrice;

    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return;
    }

    const reachedLimit =
      order.side === "LONG"
        ? price <= order.limitPrice
        : price >= order.limitPrice;

    if (!reachedLimit) return;

    coinbasePendingFillRef.current = order;

    setPendingCoinbaseFuturesLimitOrder(null);

    openFuturesPosition(
      order.side,
      1,
      order.amount,
      {
        coin: order.coin,
        price,
        stopLoss: order.stopLoss,
        takeProfit: order.takeProfit,
      }
    );

    return;
  }

  if (marketMode !== "FUTURES") return;

  const pendingOrder = pendingFuturesLimitOrder;

  if (!pendingOrder) return;

  const current = prices[pendingOrder.coin];
if (!current) return;
  if (
    pendingOrder.side === "LONG" &&
    current <= pendingOrder.limitPrice
  ) {
    const savedOrder = pendingOrder;

setSelectedCoin(savedOrder.coin);

setOffshoreTradeAmount(savedOrder.amount);
setOffshoreLeverage(savedOrder.leverage || 1);

setLimitPrice("");
    if (savedOrder.mode === "COINBASE_FUTURES") {
  setPendingCoinbaseFuturesLimitOrder(null);
} else {
  setPendingFuturesLimitOrder(null);
}

setTimeout(() => {
  openFuturesPosition(
    "LONG",
    savedOrder.leverage || 1,
    Number(savedOrder.amount)
  );
      setMessage(`Limit LONG filled for ${savedOrder.coin}`);
    }, 0);
  }

  if (
    pendingOrder.side === "SHORT" &&
    current >= pendingOrder.limitPrice
  ) {
    const savedOrder = pendingOrder;

setSelectedCoin(savedOrder.coin);

setOffshoreTradeAmount(savedOrder.amount);
setOffshoreLeverage(savedOrder.leverage || 1);

setLimitPrice("");
    if (savedOrder.mode === "COINBASE_FUTURES") {
  setPendingCoinbaseFuturesLimitOrder(null);
} else {
  setPendingFuturesLimitOrder(null);
}

setTimeout(() => {
  openFuturesPosition(
    "SHORT",
    savedOrder.leverage || 1,
    Number(savedOrder.amount)
  );
      setMessage(`Limit SHORT filled for ${savedOrder.coin}`);
    }, 0);
  }
}, [
  prices,
  marketMode,
  pendingFuturesLimitOrder,
  pendingCoinbaseFuturesLimitOrder,
  selectedCoin,
  topOfBook.bestAsk,
  topOfBook.bestBid,
  coinbaseMarginSnapshot,
]);

useEffect(() => {
  Object.entries(positions).forEach(([coin, qty]) => {
    const asset = coin as AssetSymbol;

    if (Number(qty) <= 0) return;

    const current = prices[asset];
    const risk = spotRiskSettings[asset];

    if (!current || !risk) return;

    const takeProfitHit =
      risk.takeProfit != null &&
      current >= risk.takeProfit;

    const stopLossHit =
      risk.stopLoss != null &&
      current <= risk.stopLoss;

    if (!takeProfitHit && !stopLossHit) return;

    closeSpotPosition({
      coin: asset,
      quantity: Number(qty),
      currentPrice: current,
      reason: takeProfitHit ? "TP" : "SL",
    });

    setMessage(
      `${takeProfitHit ? "Take Profit" : "Stop Loss"} hit on ${asset}`
    );
  });
}, [prices, selectedCoin, positions, spotRiskSettings]);

useEffect(() => {
  if (
  marketMode !== "FUTURES" &&
  marketMode !== "COINBASE_FUTURES"
) {
  return;
}
  if (futuresPositions.length === 0) return;

futuresPositions.forEach((position, index) => {
  const positionMarketMode = position.marketMode ?? "FUTURES";

  if (positionMarketMode !== marketMode) return;
  if (position.coin !== selectedCoin) return;

  const current = prices[position.coin as AssetSymbol];
if (!current) return;
const takeProfitHit =
  position.takeProfit != null &&
  (position.side === "LONG"
    ? current >= position.takeProfit
    : current <= position.takeProfit);

const stopLossHit =
  position.stopLoss != null &&
  (position.side === "LONG"
    ? current <= position.stopLoss
    : current >= position.stopLoss);

    if (!takeProfitHit && !stopLossHit) return;

closeFuturesPosition({
  position,
  exitPrice: current,
  reason: takeProfitHit ? "TP" : "SL",
  index,
});

    setMessage(
      `${takeProfitHit ? "Take Profit" : "Stop Loss"} hit on ${position.coin}`
    );
  });
}, [prices]);

useEffect(() => {
  if (!simulatorReady) return;

  let cancelled = false;

  async function loadCandles() {
    const candleKey = `${marketMode}-${selectedSymbol}-${selectedTimeframe}`;

    try {
setCandlesReadyFor("");
setHistory([]);
setTimeframeStructures({});

initialRangeKeyRef.current = "";
loadedHistoryRef.current = null;

if (marketMode === "STOCKS") await updateStockPrices();
else await updatePrices();

const candleUrl =
  marketMode === "STOCKS"
    ? `/api/stock-candles?symbol=${selectedStock}&timeframe=${selectedTimeframe}&t=${Date.now()}`
    : marketMode === "COINBASE_FUTURES"
    ? `/api/futures-candles?symbol=${selectedCoin}&timeframe=${selectedTimeframe}&t=${Date.now()}`
    : `/api/candles?symbol=${selectedCoin}&timeframe=${selectedTimeframe}&t=${Date.now()}`;

const response = await fetch(candleUrl, { cache: "no-store" });

const data = await response.json();


if (cancelled) return;

if (!Array.isArray(data)) {
  console.log("Candles API returned:", data);
  return;
}

loadedHistoryRef.current = { chartKey: candleKey };
setHistory(data);

const intelligence = getMarketIntelligence(data);

setTimeframeStructures((prev) => ({
  ...prev,

  [selectedTimeframe]: {
    direction: intelligence.direction,

    structure: intelligence.structure,

    momentum:
      intelligence.momentumAnalysis?.momentum,

    conviction:
      intelligence.marketConviction,

    extension:
      intelligence.maStructureExtension,

    bouncePressure:
      intelligence.bouncePressure,

    momentumStage:
      intelligence.momentumStage,
  },
}));

const higherTimeframeMap: Record<string, string[]> = {
  "1M": ["5M", "15M"],
  "5M": ["15M", "1H"],
  "15M": ["30M", "1H"],
  "30M": ["1H", "2H"],
  "1H": ["2H", "4H"],
  "2H": ["4H", "6H"],
  "4H": ["6H", "1D"],
  "6H": ["1D"],
  "1D": ["1W"],
  "1W": ["1MO"],
  "1MO": [],
};

const higherTimeframes =
  marketMode === "STOCKS"
    ? (higherTimeframeMap[selectedTimeframe] ?? []).filter(
        (timeframe) => timeframe !== "1W" && timeframe !== "1MO"
      )
    : higherTimeframeMap[selectedTimeframe] ?? [];

for (const timeframe of higherTimeframes) {
  const higherTimeframeUrl =
    marketMode === "COINBASE_FUTURES"
      ? `/api/futures-candles?symbol=${selectedCoin}&timeframe=${timeframe}&t=${Date.now()}`
      : marketMode === "STOCKS"
      ? `/api/stock-candles?symbol=${selectedStock}&timeframe=${timeframe}&t=${Date.now()}`
      : `/api/candles?symbol=${selectedCoin}&timeframe=${timeframe}&t=${Date.now()}`;

  const higherResponse = await fetch(
    higherTimeframeUrl,
    { cache: "no-store" }
  );

  const higherData = await higherResponse.json();

  if (cancelled) return;

  if (!Array.isArray(higherData)) continue;

  const higherIntelligence =
    getMarketIntelligence(higherData);

  setTimeframeStructures((prev) => ({
    ...prev,

    [timeframe]: {
      direction: higherIntelligence.direction,
      structure: higherIntelligence.structure,
      momentum:
        higherIntelligence.momentumAnalysis?.momentum,
      conviction:
        higherIntelligence.marketConviction,
      extension:
        higherIntelligence.maStructureExtension,
      bouncePressure:
        higherIntelligence.bouncePressure,
      momentumStage:
        higherIntelligence.momentumStage,
    },
  }));
}

if (cancelled) return;

setCandlesReadyFor(candleKey);
    } catch (error) {
      if (!cancelled) {
        console.error("Failed to load candles:", error);
      }
    }
  }

  loadCandles();

  return () => {
    cancelled = true;
  };
}, [marketMode, selectedCoin, selectedStock, selectedTimeframe, simulatorReady]);

useEffect(() => {
  if (marketMode === "STOCKS") return;
  if (!simulatorReady) {
    return;
  }

  if (marketMode === "COINBASE_FUTURES") {
    setTopOfBook({
      bestBid: null,
      bestAsk: null,
      mid: null,
    });
  }

const productId =
  marketMode === "COINBASE_FUTURES"
    ? COINBASE_FUTURES_PRODUCT_IDS[
        selectedCoin as keyof typeof COINBASE_FUTURES_PRODUCT_IDS
      ]
    : COINBASE_PRODUCT_IDS[selectedCoin];
    

  if (!productId) {
    return;
  }

let pageCached = false;

const handlePageHide = (event: PageTransitionEvent) => {
  if (!event.persisted) return;

  pageCached = true;
};

const handlePageShow = (event: PageTransitionEvent) => {
  if (!event.persisted) return;

  window.location.reload();
};

window.addEventListener("pagehide", handlePageHide);
window.addEventListener("pageshow", handlePageShow);

let futuresOrderBook = createCoinbaseFuturesOrderBook();

  const unsubscribe = subscribeToCoinbaseMarket(
    productId,
    marketMode === "COINBASE_FUTURES"
      ? "level2"
      : "market_trades",
    (message) => {
    try {

if (
  marketMode === "COINBASE_FUTURES" &&
  message.channel === "l2_data"
) {
  let updates: any[] = [];

  for (const event of message.events ?? []) {
    if (event.type === "snapshot") {
      futuresOrderBook = createCoinbaseFuturesOrderBook();
      updates = [];
    }

    updates.push(...(event.updates ?? []));
  }

const book = futuresOrderBook.applyUpdates(updates);
setTopOfBook(book);

if (book.mid !== null) {
  const mid = book.mid;
  const livePrice = mid;
 
  setPrices((prev) => ({
    ...prev,
    [selectedCoin]: livePrice,
  }));

setHistory((prev) => {
  if (!prev.length) return prev;

  const updated = [...prev];
  const last = updated.at(-1)!;
  const candleStart = getCurrentCandleStart(selectedTimeframe);

  if (candleStart > Number(last.time)) {
    updated.push({ time: String(candleStart), price: livePrice, open: livePrice, high: livePrice, low: livePrice, close: livePrice, volume: 0 });
  } else {
    updated[updated.length - 1] = { ...last, price: livePrice, close: livePrice, high: Math.max(Number(last.high), livePrice), low: Math.min(Number(last.low), livePrice) };
  }

  return updated;
});

}

  return;
}

if (
  message.channel !== "market_trades" &&
  message.channel !== "l2_data"
) {
  return;
}

      const events = Array.isArray(message.events)
        ? message.events
        : [];

      const trades = events.flatMap(
        (marketEvent: any) =>
          Array.isArray(marketEvent.trades)
            ? marketEvent.trades
            : []
      );

      if (trades.length === 0) {
        return;
      }

      setHistory((previousHistory) => {
        if (previousHistory.length === 0) {
          return previousHistory;
        }

        const updatedHistory = [
          ...previousHistory,
        ];

        const timeframeMs =
          getTimeframeMs(selectedTimeframe);

        for (const trade of trades) {
          if (trade.product_id !== productId) {
            continue;
          }

          const tradePrice = Number(
            trade.price
          );

          const tradeSize = Number(
            trade.size
          );

          const tradeTime = new Date(
            trade.time
          ).getTime();

          if (
            !Number.isFinite(tradePrice) ||
            !Number.isFinite(tradeSize) ||
            !Number.isFinite(tradeTime)
          ) {
            continue;
          }

          const candleStart =
            selectedTimeframe === "1MO"
              ? Date.UTC(
                  new Date(tradeTime).getUTCFullYear(),
                  new Date(tradeTime).getUTCMonth(),
                  1
                )
              : selectedTimeframe === "1W"
              ? Date.UTC(
                  new Date(tradeTime).getUTCFullYear(),
                  new Date(tradeTime).getUTCMonth(),
                  new Date(tradeTime).getUTCDate() -
                    ((new Date(tradeTime).getUTCDay() + 6) % 7)
                )
              : Math.floor(tradeTime / timeframeMs) * timeframeMs;

          const lastCandle =
            updatedHistory[
              updatedHistory.length - 1
            ];

          const lastCandleTime =
            Number(lastCandle.time);

          if (candleStart > lastCandleTime) {
            updatedHistory.push({
              time: String(candleStart),
              price: tradePrice,
              open: tradePrice,
              high: tradePrice,
              low: tradePrice,
              close: tradePrice,
              volume: tradeSize,
            });

            continue;
          }

          if (candleStart === lastCandleTime) {
            updatedHistory[
              updatedHistory.length - 1
            ] = {
              ...lastCandle,
              price: tradePrice,
              close: tradePrice,
              high: Math.max(
                lastCandle.high,
                tradePrice
              ),
              low: Math.min(
                lastCandle.low,
                tradePrice
              ),
              volume:
                Number(
                  lastCandle.volume ?? 0
                ) + tradeSize,
            };
          }
        }

        return updatedHistory;
      });

      const latestTrade =
        trades[trades.length - 1];

      const latestPrice = Number(
        latestTrade?.price
      );

      if (Number.isFinite(latestPrice)) {
        setPrices((previousPrices) => ({
          ...previousPrices,
          [selectedCoin]: latestPrice,
        }));
      }
    } catch (error) {
      console.error(
        "Coinbase WebSocket message failed:",
        error
      );
    }
    }
  );

return () => {
  window.removeEventListener("pagehide", handlePageHide);
  window.removeEventListener("pageshow", handlePageShow);

  unsubscribe(pageCached);
};

}, [
  marketMode,
  selectedCoin,
  selectedTimeframe,
  simulatorReady,
]);


useEffect(() => {
const candleKey =
  `${marketMode}-${selectedSymbol}-${selectedTimeframe}`;

  if (
    candlesReadyFor !== candleKey ||
    history.length < 50
  ) {
    setDetectedTrendline(null);
    return;
  }

setDetectedTrendline(
  detectMarketTrendline(
    history,
    marketIntelligence?.structure
  )
);
}, [
  history,
  candlesReadyFor,
marketMode,
selectedSymbol,
selectedTimeframe,
  marketIntelligence?.structure,
]);

useEffect(() => {
  const container = chartRef.current;

  if (!container) return;
  if (chartInstanceRef.current) return;

  const chart = createChart(container, {
    autoSize: true,

    layout: {
      attributionLogo: false,
      background: {
        type: ColorType.Solid,
        color: "#0f172a",
      },
      textColor: "#d4d4d8",
    },

    grid: {
      vertLines: {
        color: "#1f2937",
      },
      horzLines: {
        color: "#1f2937",
      },
    },

    crosshair: {
      mode: CrosshairMode.Normal,
    },

handleScroll: {
  mouseWheel: true,
  pressedMouseMove: window.innerWidth >= 1280,
  horzTouchDrag: true,
  vertTouchDrag: false,
},

handleScale: {
  mouseWheel: true,
  pinch: true,
},

    rightPriceScale: {
      borderColor: "#27272a",
      visible: true,
      entireTextOnly: true,
      scaleMargins: {
        top: 0.05,
        bottom: 0.28,
      },
    },

    timeScale: {
      visible: true,
      borderVisible: true,
      borderColor: "#3f3f46",
      timeVisible: false,
      secondsVisible: false,
      fixLeftEdge: true,
      fixRightEdge: false,
      rightOffset: 30,
      barSpacing: 3,
      minBarSpacing: 1,
    },
  });

  const candleSeries = chart.addSeries(CandlestickSeries, {
    upColor: "#16a34a",
    downColor: "#dc2626",
    borderVisible: false,
    wickUpColor: "#16a34a",
    wickDownColor: "#dc2626",
    priceLineVisible: true,
    lastValueVisible: true,

    priceFormat: {
      type: "price",
      precision: 2,
      minMove: 0.01,
    },
  });

  candleSeries.priceScale().applyOptions({
    scaleMargins: {
      top: 0.05,
      bottom: 0.28,
    },
  });

  const volumeSeries = chart.addSeries(HistogramSeries, {
    priceFormat: {
      type: "volume",
    },
    priceScaleId: "volume",
  });

  chart.priceScale("volume").applyOptions({
    scaleMargins: {
      top: 0.78,
      bottom: 0,
    },
    visible: false,
  });

  const rsiSeries = chart.addSeries(LineSeries, {
    color: "#f97316",
    lineWidth: 2,
    priceScaleId: "rsi",
    priceLineVisible: false,
    lastValueVisible: true,
  });

  chart.priceScale("rsi").applyOptions({
    scaleMargins: {
      top: 0.78,
      bottom: 0,
    },
    visible: false,
  });

  rsiSeries.createPriceLine({
    price: 70,
    color: "#ef4444",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: false,
    title: "",
  });

  rsiSeries.createPriceLine({
    price: 50,
    color: "#64748b",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: false,
    title: "",
  });

  rsiSeries.createPriceLine({
    price: 30,
    color: "#22c55e",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: false,
    title: "",
  });

  const ma7Series = chart.addSeries(LineSeries, {
    color: "#facc15",
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: false,
  });

  const ma25Series = chart.addSeries(LineSeries, {
    color: "#38bdf8",
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: false,
  });

  const ma99Series = chart.addSeries(LineSeries, {
    color: "#a78bfa",
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: false,
  });


  chartInstanceRef.current = chart;
  candleSeriesRef.current = candleSeries;
  volumeSeriesRef.current = volumeSeries;
  rsiSeriesRef.current = rsiSeries;
  ma7SeriesRef.current = ma7Series;
  ma25SeriesRef.current = ma25Series;
  ma99SeriesRef.current = ma99Series;

  chart.subscribeCrosshairMove((param) => {
    if (!param.time) {
      setSelectedCandleDate("Hover a candle");
      return;
    }

    const rsiData = param.seriesData.get(rsiSeries);

    if (
      indicatorPanelRef.current === "RSI" &&
      rsiData &&
      "value" in rsiData
    ) {
      setSelectedCandleDate(
        `RSI: ${Number(rsiData.value).toFixed(2)}`
      );

      return;
    }

    const time = param.time as any;

    if (typeof time === "object") {
      const date = new Date(
        time.year,
        time.month - 1,
        time.day
      );

      setSelectedCandleDate(
        date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      );
    }
  });

  return () => {
    chart.remove();

    chartInstanceRef.current = null;
    candleSeriesRef.current = null;
    volumeSeriesRef.current = null;
    rsiSeriesRef.current = null;
    ma7SeriesRef.current = null;
    ma25SeriesRef.current = null;
    ma99SeriesRef.current = null;

  };
}, []);


useEffect(() => {
  const rangeKey =
    `${marketMode}-${selectedSymbol}-${selectedTimeframe}`;

  const loadedHistory = loadedHistoryRef.current;

  if (
    !chartRef.current ||
    history.length === 0 ||
    loadedHistory?.chartKey !== rangeKey
  ) {
    return;
  }


const chartData = history
  .map((item) => ({
    time: Math.floor(Number(item.time) / 1000) as any,
    open: item.open,
    high: item.high,
    low: item.low,
    close: item.close,
    volume: item.volume,
  }))
  .filter((item, index, array) => {
    return index === 0 || item.time > array[index - 1].time;
  });


candleSeriesRef.current.applyOptions({
  priceFormat: {
    type: "price",
    ...(marketMode === "COINBASE_FUTURES"
      ? getCoinbaseFuturesPriceFormat(selectedCoin)
      : marketMode === "SPOT" || marketMode === "FUTURES"
        ? getCryptoPriceFormat(selectedCoin)
        : { precision: 2, minMove: 0.01 }),
  },
});

  candleSeriesRef.current?.setData(
    chartData.map((item) => ({
      time: item.time,
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
    }))
  );

if (
  chartData.length > 0 &&
  initialRangeKeyRef.current !== rangeKey &&
  (window.innerWidth >= 1280 || mobileView === "TRADE")
) {
  const containerWidth =
    chartRef.current?.clientWidth ?? 0;

const visibleCandles =
  containerWidth < 700 ? 70 : 160;

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    if (
      !chartInstanceRef.current ||
      loadedHistoryRef.current !== loadedHistory ||
      initialRangeKeyRef.current === rangeKey
    ) {
      return;
    }

chartInstanceRef.current
  .priceScale("right")
  .applyOptions({
    autoScale: true,
  });

    const timeScale = chartInstanceRef.current.timeScale();

    timeScale.applyOptions({
      fixLeftEdge: chartData.length >= visibleCandles,
    });

    timeScale.setVisibleLogicalRange({
      from: chartData.length - visibleCandles,
      to: chartData.length + 12,
    });

    initialRangeKeyRef.current = rangeKey;
  });
});
}

if (indicatorPanel === "VOLUME") {
  volumeSeriesRef.current?.setData(
    chartData.map((item) => ({
      time: item.time,
      value: Number.isFinite(item.volume)
        ? Math.max(0, Math.min(item.volume, 90071992547409))
        : 0,
      color:
        item.close >= item.open
          ? "rgba(34,197,94,0.55)"
          : "rgba(239,68,68,0.55)",
    }))
  );

  rsiSeriesRef.current?.setData([]);
}

if (indicatorPanel === "RSI") {
  rsiSeriesRef.current?.setData(buildRSIData(14));

  volumeSeriesRef.current?.setData([]);
}

function buildMAData(period: number) {
  return chartData
    .map((item, index, array) => {
      if (index < period - 1) return null;

      const slice = array.slice(index - period + 1, index + 1);

      const average =
        slice.reduce((sum, candle) => sum + candle.close, 0) / period;

      return {
        time: item.time,
        value: average,
      };
    })
    .filter(Boolean) as { time: any; value: number }[];
}

function buildRSIData(period = 14) {
  return chartData
    .map((item, index, array) => {
      if (index < period) return null;

      const slice = array.slice(index - period, index + 1);

      let gains = 0;
      let losses = 0;

      for (let i = 1; i < slice.length; i++) {
        const change = slice[i].close - slice[i - 1].close;

        if (change > 0) gains += change;
        if (change < 0) losses += Math.abs(change);
      }

      const averageGain = gains / period;
      const averageLoss = losses / period;

      let rsi = 50;

      if (averageLoss === 0) rsi = 100;
      else if (averageGain === 0) rsi = 0;
      else {
        const rs = averageGain / averageLoss;
        rsi = 100 - 100 / (1 + rs);
      }

      return {
        time: item.time,
        value: Number(rsi.toFixed(2)),
      };
    })
    .filter(Boolean) as { time: any; value: number }[];
}

ma7SeriesRef.current?.setData(buildMAData(7));
ma25SeriesRef.current?.setData(buildMAData(25));
ma99SeriesRef.current?.setData(buildMAData(99));

liquidationLinesRef.current.forEach((line) => {
  candleSeriesRef.current?.removePriceLine(line);
});

liquidationLinesRef.current = [];


if (
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
) {
const activePosition = futuresPositions.find((position) => {
  const positionMarketMode = position.marketMode ?? "FUTURES";

  return (
    positionMarketMode === marketMode &&
    position.coin === selectedCoin
  );
});

  if (
    activePosition &&
    activePosition.liquidationPrice != null
  ) {
    const line = candleSeriesRef.current?.createPriceLine({
      price: activePosition.liquidationPrice,
      color: "#ef4444",
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title: "LQ",
    });

    if (line) {
      liquidationLinesRef.current.push(line);
    }
  }
}

entryLinesRef.current.forEach((line) => {
  candleSeriesRef.current?.removePriceLine(line);
});

entryLinesRef.current = [];

riskLinesRef.current.forEach((line) => {
  candleSeriesRef.current?.removePriceLine(line);
});

riskLinesRef.current = [];

const activeEntryPosition =
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
    ? futuresPositions.find((position) => {
        const positionMarketMode = position.marketMode ?? "FUTURES";

        return (
          positionMarketMode === marketMode &&
          position.coin === selectedCoin
        );
      })
    : null;

if (
  (marketMode === "FUTURES" ||
    marketMode === "COINBASE_FUTURES") &&
  activeEntryPosition
) {
  const entryLine = candleSeriesRef.current?.createPriceLine({
    price: activeEntryPosition.entryPrice,
color: "#64748b",
lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "ET",
  });

  if (entryLine) {
    riskLinesRef.current.push(entryLine);
  }
}

if (marketMode === "SPOT" && positions[selectedCoin] > 0) {
  const entryLine = candleSeriesRef.current?.createPriceLine({
    price: averagePrices[selectedCoin],
color: "#64748b",
lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "ET",
  });

  if (entryLine) {
    riskLinesRef.current.push(entryLine);
  }
}

const selectedSpotRisk =
  spotRiskSettings[selectedCoin];

const selectedFuturesPosition =
  futuresPositions.find((position) => {
    const positionMarketMode = position.marketMode ?? "FUTURES";

    return (
      positionMarketMode === marketMode &&
      position.coin === selectedCoin
    );
  });

const hasOpenSpotPosition =
  positions[selectedCoin] > 0;

const activeTakeProfit =
  marketMode === "SPOT"
    ? hasOpenSpotPosition
      ? selectedSpotRisk?.takeProfit
      : takeProfit !== ""
      ? Number(takeProfit)
      : null
    : selectedFuturesPosition
    ? selectedFuturesPosition.takeProfit
    : takeProfit !== ""
    ? Number(takeProfit)
    : null;

const activeStopLoss =
  marketMode === "SPOT"
    ? hasOpenSpotPosition
      ? selectedSpotRisk?.stopLoss
      : stopLoss !== ""
      ? Number(stopLoss)
      : null
    : selectedFuturesPosition
    ? selectedFuturesPosition.stopLoss
    : stopLoss !== ""
    ? Number(stopLoss)
    : null;

if (activeTakeProfit != null) {
  const tpLine = candleSeriesRef.current?.createPriceLine({
    price: activeTakeProfit,
    color: "#22c55e",
    lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "TP",
  });

  if (tpLine) {
    riskLinesRef.current.push(tpLine);
  }
}

if (activeStopLoss != null) {
  const slLine = candleSeriesRef.current?.createPriceLine({
    price: activeStopLoss,
    color: "#ef4444",
    lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "SL",
  });

  if (slLine) {
    riskLinesRef.current.push(slLine);
  }
}

}, [
  history,
  futuresPositions,
  positions,
  averagePrices,
  spotRiskSettings,
  marketMode,
  selectedCoin,
  takeProfit,
  stopLoss,
  indicatorPanel,
  mobileView,
]);

useEffect(() => {
  if (window.innerWidth < 1280 && mobileView !== "TRADE") return;
  if (!candleSeriesRef.current) return;

  candleSeriesRef.current.applyOptions({
    autoscaleInfoProvider: (original: any) => {
      const info = original();

      if (!info?.priceRange || gabyChartHighlights.length === 0) return info;

const zones = gabyChartHighlights.filter(
  (x): x is GabyChartHighlight & { low: number; high: number } =>
    "low" in x && "high" in x
);

const scenarioPrices = gabyScenarioArrows.flatMap((arrow) =>
  arrow.type === "SCENARIO_ARROW"
    ? [arrow.startPrice, arrow.targetPrice].filter(
        (price): price is number =>
          typeof price === "number" && Number.isFinite(price)
      )
    : []
);

const dynamicDrawings = gabyChartHighlights.flatMap(
  (highlight) =>
    highlight.type === "DYNAMIC"
      ? [highlight.drawing]
      : []
);

const dynamicGeometryPrices = dynamicDrawings.flatMap(
  (drawing) => {
    switch (drawing.kind) {
      case "PATH":
        return drawing.points.map(
          (point) => point.price
        );

      case "ZONE":
        return [
          drawing.start.price,
          drawing.end.price,
        ];

      case "LABEL":
      case "MARKER":
        return [drawing.point.price];

      default:
        return [];
    }
  }
);

const focusMin = Math.min(
  info.priceRange.minValue,
  ...dynamicGeometryPrices
);

const focusMax = Math.max(
  info.priceRange.maxValue,
  ...dynamicGeometryPrices
);

const dynamicReferencePrices = dynamicDrawings.flatMap(
  (drawing) => {
    switch (drawing.kind) {
      case "PRICE_ZONE":
        return (
          dynamicGeometryPrices.length === 0 ||
          (
            drawing.low <= focusMax &&
            drawing.high >= focusMin
          )
        )
          ? [drawing.low, drawing.high]
          : [];

      case "LEVEL":
        return (
          dynamicGeometryPrices.length === 0 ||
          (
            drawing.price >= focusMin &&
            drawing.price <= focusMax
          )
        )
          ? [drawing.price]
          : [];

      default:
        return [];
    }
  }
);

const allPrices = [
  ...zones.flatMap((zone) => [zone.low, zone.high]),
  ...scenarioPrices,
  ...dynamicGeometryPrices,
  ...dynamicReferencePrices,
].filter((price) => Number.isFinite(price) && price > 0);

if (allPrices.length === 0) return info;

const low = Math.min(...allPrices);
const high = Math.max(...allPrices);

      const minValue = Math.min(info.priceRange.minValue, low);
      const maxValue = Math.max(info.priceRange.maxValue, high);
      const padding = (maxValue - minValue) * 0.08;

      return {
        ...info,
        priceRange: {
          minValue: minValue - padding,
          maxValue: maxValue + padding,
        },
      };
    },
  });

  chartInstanceRef.current
    ?.priceScale("right")
    .applyOptions({ autoScale: true });
}, [gabyChartHighlights, gabyScenarioArrows, mobileView]);

function buildTradeContext() {

  return {
market: {
  coin: selectedSymbol,
      timeframe: selectedTimeframe,
      entryPrice: currentPrice || null,
      marketAnalysisSummary: marketAnalysisSummary || null,

      marketDirection: movingAverageAnalysis?.direction || null,
      marketStructure: structureAnalysis?.structure || null,
      marketConviction: marketIntelligence?.marketConviction || null,

      momentum:
        marketIntelligence?.momentumAnalysis?.momentum || null,

      volume:
        marketIntelligence?.volumeAnalysis?.volume || null,

      rsi:
        marketIntelligence?.rsiAnalysis || null,

      pattern:
        marketIntelligence?.patternAnalysis || null,

      priceLocation: priceLocation || null,
      entryQuality: currentEntryQuality || null,

nearestSupport: marketIntelligence?.nearestSupport || null,
nearestResistance: marketIntelligence?.nearestResistance || null,
supportLevels: marketIntelligence?.supportLevels || [],
resistanceLevels: marketIntelligence?.resistanceLevels || [],

      movingAverageAnalysis:
        movingAverageAnalysis || null,
    },

    account: {
      balanceAtEntry: balance,
      marginUsedAtEntry: marginUsed,
      marketMode,
    },

    createdAt: new Date().toISOString(),
  };
}

async function closeFuturesPosition({
  position,
  exitPrice,
  reason,
  index,
}: {
  position: any;
  exitPrice: number;
  reason: FuturesCloseReason;
  index: number;
}) {
  const pnl =
    position.side === "LONG"
      ? (exitPrice - position.entryPrice) * position.quantity
      : (position.entryPrice - exitPrice) * position.quantity;

const exitFeeRate =
  (position.marketMode ?? "FUTURES") === "FUTURES"
    ? 0.0004
    : 0.001;

const exitFee =
  (position.positionSize || position.margin * position.leverage) *
  exitFeeRate;

  const netPnl =
    reason === "LIQUIDATION"
      ? -position.margin
      : pnl - (position.entryFee || 0) - exitFee;

  const snapshotId = crypto.randomUUID();

const management =
  position.id && futuresPositionManagement[position.id]
    ? futuresPositionManagement[position.id]
    : null;

const durationMinutes =
  management?.openedAt
    ? Math.round(
        (Date.now() - new Date(management.openedAt).getTime()) / 60000
      )
    : null;

const exitPercent =
  position.entryPrice > 0
    ? position.side === "LONG"
      ? ((exitPrice - position.entryPrice) / position.entryPrice) * 100
      : ((position.entryPrice - exitPrice) / position.entryPrice) * 100
    : 0;

const givebackPercent =
  management
    ? Math.max(0, management.highestUnrealizedPercent - exitPercent)
    : 0;

const exitEfficiency =
  management && management.highestUnrealizedPercent > 0
    ? Math.min(
        100,
        Math.max(
          0,
          (exitPercent / management.highestUnrealizedPercent) * 100
        )
      )
    : 0;

const priceActionContext = buildTradePriceActionContext(
  history,
  management?.openedAt || position.tradeContext?.createdAt
);

  const baseReview = reviewTrade({
    mode: "FUTURES",
    side: position.side,
    entryPrice: position.entryPrice,
    exitPrice,
    pnl: netPnl,
    grossPnl: pnl,
    totalFees: (position.entryFee || 0) + exitFee,
    leverage: position.leverage,
    margin: position.margin,
    positionSize: position.positionSize || position.margin * position.leverage,
    stopLoss: position.stopLoss,
takeProfit: position.takeProfit,

management: management
  ? {
      openedAt: management.openedAt,
      durationMinutes,

      highestUnrealizedPnl: management.highestUnrealizedPnl,
      lowestUnrealizedPnl: management.lowestUnrealizedPnl,

      highestUnrealizedPercent: management.highestUnrealizedPercent,
      lowestUnrealizedPercent: management.lowestUnrealizedPercent,

      exitPercent,
      givebackPercent,
      exitEfficiency,
    }
  : null,
priceActionContext,
tradeContext: position.tradeContext,
  });

  const automaticReview = {
    ...baseReview,
    snapshotId,
  };

setTradeReviews((prev) => [
  {
    snapshotId,
    mode: position.marketMode ?? "FUTURES",
    coin: position.coin,
    side: position.side,

    leverage: position.leverage,
    margin: position.margin,
    positionSize: position.positionSize,
    balanceAtEntry: position.balanceAtEntry,

    tradeContext: position.tradeContext || null,
    review: automaticReview,
  },
  ...prev,
]);

  setBalance((prev) =>
    reason === "LIQUIDATION"
      ? prev
      : prev + position.margin + netPnl
  );

  setMarginUsed((prev) =>
    Math.max(0, prev - position.margin)
  );

setFuturesPositions((prev) =>
  prev.filter((item, i) =>
    position.id ? item.id !== position.id : i !== index
  )
);

if (position.id) {
  setFuturesPositionManagement((prev) => {
    const updated = { ...prev };
    delete updated[position.id];
    return updated;
  });
}

  if (user && isPaid) {
    try {
      const response = await fetch("/api/simulator-trade-reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "SAVE_REVIEW",
          expectedUserId: user.id,
          review: {
            snapshotId,
            mode: position.marketMode ?? "FUTURES",
            coin: position.coin,
            side: position.side,

            leverage: position.leverage,
            margin: position.margin,
            positionSize:
              position.positionSize ||
              position.margin * position.leverage,
            balanceAtEntry:
              position.balanceAtEntry || startingBalance,

            tradeContext: position.tradeContext || null,
            review: automaticReview,

            tradeResult: {
              entryPrice: position.entryPrice,
              exitPrice,
              pnl: netPnl,
              grossPnl: pnl,
              entryFee: position.entryFee || 0,
              exitFee,
              totalFees: (position.entryFee || 0) + exitFee,
              status:
                reason === "TP"
                  ? "TAKE PROFIT"
                  : reason === "SL"
                  ? "STOP LOSS"
                  : reason === "LIQUIDATION"
                  ? "LIQUIDATED"
                  : "MANUAL CLOSE",
              closedReason: reason,
              closedAt: new Date().toISOString(),
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Futures trade review saving failed");
      }
    } catch (error) {
      console.error("Failed to save Futures trade review:", error);
    }
  }

  setFuturesHistory((prev) => [
    {
      ...position,
      snapshotId,
      exitPrice,
      pnl: netPnl,
      grossPnl: pnl,
      entryFee: position.entryFee || 0,
      exitFee,
      totalFees: (position.entryFee || 0) + exitFee,
      status:
        reason === "TP"
          ? "TAKE PROFIT"
          : reason === "SL"
          ? "STOP LOSS"
          : reason === "LIQUIDATION"
          ? "LIQUIDATED"
          : "MANUAL CLOSE",
      positionSize: position.positionSize || position.margin * position.leverage,
      balanceAtEntry: position.balanceAtEntry || startingBalance,
      stopLoss: position.stopLoss,
      takeProfit: position.takeProfit,
      closedReason: reason,
      closedAt: new Date().toISOString(),
      tradeContext: position.tradeContext || null,
automaticReview,
review: automaticReview,

management: automaticReview.engine.management,
exit: automaticReview.engine.exit,

time: new Date().toLocaleTimeString(),
    },
    ...prev,
  ]);

  setTakeProfit("");
  setStopLoss("");


}

async function closeSpotPosition({
  coin,
  quantity,
  currentPrice,
  reason,
  exitFeeRate = spotTakerFeeRate,
}: {
  coin: AssetSymbol;
  quantity: number;
  currentPrice: number;
  reason: "MANUAL" | "TP" | "SL";
  exitFeeRate?: number;
}) {

  console.log("CLOSE SPOT", {
    coin,
    reason,
  });

console.log("SPOT CLOSE FUNCTION HIT", {
  coin,
  quantity,
  currentPrice,
  reason,
});

  const ownedAmount = positions[coin];

  if (ownedAmount <= 0) {
    setMessage(`No ${coin} owned.`);
    return null;
  }

  const quantityToClose = Math.min(quantity, ownedAmount);

  const sellValue = quantityToClose * currentPrice;
  
const spotExitFee = sellValue * exitFeeRate;

  const netSellValue = sellValue - spotExitFee;

  const avgEntryPrice = averagePrices[coin] || 0;

  const grossSpotPnl =
    (currentPrice - avgEntryPrice) * quantityToClose;

const totalEntryFee =
  spotPositionFacts[coin]?.entryFee ?? 0;

const spotEntryFeePaid =
  totalEntryFee * (quantityToClose / ownedAmount);

  const spotPnl =
    grossSpotPnl - spotEntryFeePaid - spotExitFee;

const snapshotId = crypto.randomUUID();

const management = spotPositionManagement[coin] || null;

const tradeContext =
  management?.tradeContext ??
  buildTradeContext();

const durationMinutes =
  management?.openedAt
    ? Math.round(
        (Date.now() - new Date(management.openedAt).getTime()) / 60000
      )
    : null;

const exitPercent =
  avgEntryPrice > 0
    ? ((currentPrice - avgEntryPrice) / avgEntryPrice) * 100
    : 0;

const givebackPercent =
  management
    ? Math.max(
        0,
        management.highestUnrealizedPercent - exitPercent
      )
    : 0;

const exitEfficiency =
  management && management.highestUnrealizedPercent > 0
    ? Math.min(
        100,
        Math.max(
          0,
          (exitPercent / management.highestUnrealizedPercent) * 100
        )
      )
    : 0;

const priceActionContext = buildTradePriceActionContext(
  history,
  management?.openedAt || tradeContext?.createdAt
);    

  const baseReview = reviewTrade({
    mode: "SPOT",
    side: "LONG",
    entryPrice: avgEntryPrice,
    exitPrice: currentPrice,
    pnl: spotPnl,
    grossPnl: grossSpotPnl,
    totalFees: spotEntryFeePaid + spotExitFee,
    stopLoss: spotRiskSettings[coin]?.stopLoss,
takeProfit: spotRiskSettings[coin]?.takeProfit,

management: management
  ? {
      openedAt: management.openedAt,
      durationMinutes,

      highestUnrealizedPnl: management.highestUnrealizedPnl,
      lowestUnrealizedPnl: management.lowestUnrealizedPnl,

      highestUnrealizedPercent: management.highestUnrealizedPercent,
      lowestUnrealizedPercent: management.lowestUnrealizedPercent,

exitPercent,
givebackPercent,
exitEfficiency,

    }
  : null,

priceActionContext,
tradeContext,
});

  const automaticReview = {
    ...baseReview,
    snapshotId,
  };

setTradeReviews((prev) => [
  {
    snapshotId,
    mode: "SPOT",
    coin,
    side: "LONG",

    amount: avgEntryPrice * quantityToClose,
    balanceAtEntry:
      tradeContext?.account?.balanceAtEntry ?? 0,

    tradeContext,
    review: automaticReview,
  },
  ...prev,
]);

console.log("SPOT CLOSE REVIEW CREATED", {
  snapshotId,
  hasAutomaticReview: !!automaticReview,
  hasReviewText: !!automaticReview?.gaby,
  automaticReview,
});

  setBalance((prev) => prev + netSellValue);

  setPositions((prev) => ({
    ...prev,
    [coin]: Math.max(0, prev[coin] - quantityToClose),
  }));

  setAveragePrices((prev) => ({
    ...prev,
    [coin]:
      ownedAmount - quantityToClose <= 0
        ? 0
        : prev[coin],
  }));

const nextSpotPositionFacts = { ...spotPositionFacts };
const facts = nextSpotPositionFacts[coin];

if (ownedAmount - quantityToClose <= 0) {
  delete nextSpotPositionFacts[coin];
} else if (facts) {
  const remainingRatio =
    (ownedAmount - quantityToClose) / ownedAmount;

  nextSpotPositionFacts[coin] = {
    ...facts,
    entryFee: facts.entryFee * remainingRatio,
    estimatedExitFee:
      facts.estimatedExitFee * remainingRatio,
    estimatedRoundTripFees:
      facts.estimatedRoundTripFees * remainingRatio,
  };
}

setSpotPositionFacts(nextSpotPositionFacts);

setSpotRiskSettings((prev) => ({
  ...prev,
  [coin]:
    ownedAmount - quantityToClose <= 0
      ? { takeProfit: null, stopLoss: null }
      : prev[coin],
}));

if (ownedAmount - quantityToClose <= 0) {
  setSpotPositionManagement((prev) => {
    const updated = { ...prev };
    delete updated[coin];
    return updated;
  });
}

setTakeProfit("");
  setStopLoss("");

setTrades((prev) => {
  const next = [
    {
      snapshotId,
      automaticReview,
      review: automaticReview,

      type:
        reason === "TP"
          ? "TAKE PROFIT"
          : reason === "SL"
          ? "STOP LOSS"
          : "SELL",

coin,
amount: sellValue,
price: currentPrice,

entryPrice: avgEntryPrice,
exitPrice: currentPrice,

stopLoss: spotRiskSettings[coin]?.stopLoss ?? null,
takeProfit: spotRiskSettings[coin]?.takeProfit ?? null,

pnl: spotPnl,
      grossPnl: grossSpotPnl,
      entryFee: spotEntryFeePaid,
      exitFee: spotExitFee,
      totalFees: spotEntryFeePaid + spotExitFee,

management: automaticReview.engine.management,

      status:
        reason === "TP"
          ? "TAKE PROFIT"
          : reason === "SL"
          ? "STOP LOSS"
          : "MANUAL CLOSE",

      closedReason: reason,
      closedAt: new Date().toISOString(),

      tradeContext,

      time: new Date().toLocaleTimeString(),
    },
    ...prev,
  ];

  console.log("NEW SPOT TRADE", next[0]);

  return next;
});

  if (user && isPaid) {
    try {
      const response = await fetch("/api/simulator-trade-reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "SAVE_REVIEW",
          expectedUserId: user.id,
          review: {
            snapshotId,

            mode: "SPOT",
            coin,
            side: "LONG",

            tradeContext,
            review: automaticReview,

            tradeResult: {
              entryPrice: avgEntryPrice,
              exitPrice: currentPrice,
              pnl: spotPnl,
              grossPnl: grossSpotPnl,
              entryFee: spotEntryFeePaid,
              exitFee: spotExitFee,
              totalFees: spotEntryFeePaid + spotExitFee,
              status:
                reason === "TP"
                  ? "TAKE PROFIT"
                  : reason === "SL"
                  ? "STOP LOSS"
                  : "MANUAL CLOSE",
              closedReason: reason,
              closedAt: new Date().toISOString(),
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Spot trade review saving failed");
      }
    } catch (error) {
      console.error("Failed to save Spot trade review:", error);
    }
  }

if (user && isPaid) {
    try {
      const response = await fetch("/api/simulator-trades", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "SAVE_TRADE",
          expectedUserId: user.id,
          trade: {
            snapshotId,

            type:
              reason === "TP"
                ? "TAKE PROFIT"
                : reason === "SL"
                ? "STOP LOSS"
                : "SELL",

            coin,
            amount: sellValue,
            price: currentPrice,

            entryPrice: avgEntryPrice,
            exitPrice: currentPrice,

            stopLoss: spotRiskSettings[coin]?.stopLoss ?? null,
            takeProfit: spotRiskSettings[coin]?.takeProfit ?? null,

            pnl: spotPnl,
            grossPnl: grossSpotPnl,
            entryFee: spotEntryFeePaid,
            exitFee: spotExitFee,
            totalFees: spotEntryFeePaid + spotExitFee,

            management: automaticReview.engine.management,

            status:
              reason === "TP"
                ? "TAKE PROFIT"
                : reason === "SL"
                ? "STOP LOSS"
                : "MANUAL CLOSE",

            closedReason: reason,
            closedAt: new Date().toISOString(),

            tradeContext,
            automaticReview,
            review: automaticReview,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Trade saving failed");
      }
    } catch (error) {
      console.error("Failed to save Spot sale:", error);
      setMessage("Trade completed, but cloud trade saving failed.");
    }
  }

if (user && isPaid) {
    try {
      const response = await fetch("/api/simulator-portfolio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "SAVE_PORTFOLIO",
          expectedUserId: user.id,
          portfolio: {
            balance: balance + netSellValue,
            positions: {
              ...positions,
              [coin]: Math.max(0, ownedAmount - quantityToClose),
            },
            averagePrices: {
              ...averagePrices,
              [coin]:
                ownedAmount - quantityToClose <= 0
                  ? 0
                  : averagePrices[coin],
            },
            spotPositionFacts: nextSpotPositionFacts,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Portfolio saving failed");
      }
    } catch (error) {
      console.error("Failed to save Spot portfolio:", error);
      setMessage("Trade completed, but cloud portfolio saving failed.");
    }
  }


  return {
    sellValue,
    netSellValue,
    grossSpotPnl,
    spotPnl,
    spotExitFee,
    snapshotId,
    automaticReview,
  };
}

function buyCoin(
  executionOrderType = orderType,
  executionCoin = selectedCoin,
  executionAmount = Number(tradeAmount),
  executionPrice = currentPrice,
  isPendingFill = false
) {

  if (!requireSignIn()) return;

  if (!executionPrice) {
    setMessage("Loading real market price...");
    return;
  }

const spotEntryFeeRate =
  executionOrderType === "LIMIT"
    ? spotMakerFeeRate
    : spotTakerFeeRate;

const spotEntryFee =
  executionAmount * spotEntryFeeRate;

  if (!executionAmount || balance < executionAmount + spotEntryFee) {
    setMessage("Invalid trade amount.");
    return;
  }

    const effectiveTradeSize = executionAmount;

const quantity =
  effectiveTradeSize / executionPrice;

  
const tradeContext = buildTradeContext();
const tradeId = crypto.randomUUID();

    if (
  !isPendingFill &&
  orderType === "LIMIT" &&
  limitPrice !== "" &&
  executionPrice > Number(limitPrice)
) {
 setPendingLimitOrder({
  coin: selectedCoin,
  amount: Number(tradeAmount),
  limitPrice: Number(limitPrice),
  side: "BUY",
  mode: "SPOT",
});

  setMessage(
    `Limit order placed for ${selectedCoin} at $${Number(limitPrice).toFixed(2)}`
  );

  return;
}

const oldQty = positions[executionCoin];
const oldAvg = averagePrices[executionCoin];

    const newQty = oldQty + quantity;

const newAvg =
  oldQty > 0
    ? (oldQty * oldAvg + quantity * executionPrice) / newQty
    : executionPrice;

    setBalance((prev) => prev - executionAmount - spotEntryFee);

if (
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
) {
  setMarginUsed((prev) => prev + Number(tradeAmount));
}

setPositions((prev) => ({
  ...prev,
  [executionCoin]: newQty,
}));

setAveragePrices((prev) => ({
  ...prev,
  [executionCoin]: newAvg,
}));

const spotPositionCost =
  newAvg * newQty;

const previousEntryFee =
  spotPositionFacts[executionCoin]?.entryFee ?? 0;

const cumulativeEntryFee =
  previousEntryFee + spotEntryFee;

const spotBreakEvenPrice =
  (spotPositionCost + cumulativeEntryFee) /
  (newQty * (1 - spotTakerFeeRate));

const spotBreakEvenValue =
  newQty * spotBreakEvenPrice;

const estimatedExitFee =
  spotBreakEvenValue * spotTakerFeeRate;

const estimatedRoundTripFees =
  cumulativeEntryFee + estimatedExitFee;

const requiredPriceMove =
  spotBreakEvenPrice - newAvg;

const requiredMovePercent =
  newAvg > 0
    ? (requiredPriceMove / newAvg) * 100
    : 0;

const nextSpotPositionFacts = {
  ...spotPositionFacts,
  [executionCoin]: {
    entryPrice: newAvg,
    breakEvenPrice: spotBreakEvenPrice,
    requiredPriceMove,
    requiredMovePercent,
    entryFee: cumulativeEntryFee,
    estimatedExitFee,
    estimatedRoundTripFees,
  },
};

setSpotPositionFacts(nextSpotPositionFacts);

if (user && isPaid) {
  fetch("/api/simulator-portfolio", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "SAVE_PORTFOLIO",
      expectedUserId: user.id,
      portfolio: {
        balance: balance - executionAmount - spotEntryFee,
        positions: {
          ...positions,
          [executionCoin]: newQty,
        },
        averagePrices: {
          ...averagePrices,
          [executionCoin]: newAvg,
        },
        spotPositionFacts: nextSpotPositionFacts,
      },
    }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Portfolio saving failed");
      }
    })
    .catch((error) => {
      console.error("Failed to save Spot portfolio:", error);
      setMessage("Trade completed, but cloud portfolio saving failed.");
    });
}

if (oldQty <= 0) {
  setSpotPositionManagement((prev) => ({
    ...prev,
[executionCoin]: {
  openedAt: new Date().toISOString(),
  tradeContext,

  highestUnrealizedPnl: 0,
  lowestUnrealizedPnl: 0,

  highestUnrealizedPercent: 0,
  lowestUnrealizedPercent: 0,
},
  }));
}

setSpotRiskSettings((prev) => ({
  ...prev,
  [executionCoin]: {
    takeProfit:
      takeProfit !== "" ? Number(takeProfit) : null,
    stopLoss:
      stopLoss !== "" ? Number(stopLoss) : null,
  },
}));

setTrades((prev) => [
{
  tradeId,
  type: "BUY",
coin: executionCoin,
amount: executionAmount,
price: executionPrice,

  entryFee: spotEntryFee,

  tradeContext,

  time: new Date().toLocaleTimeString(),
},
  ...prev,
]);

if (user && isPaid) {
  fetch("/api/simulator-trades", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "SAVE_TRADE",
      expectedUserId: user.id,
      trade: {
        tradeId,
        type: "BUY",
        coin: executionCoin,
        amount: executionAmount,
        price: executionPrice,
        entryFee: spotEntryFee,
        tradeContext,
      },
    }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Trade saving failed");
      }
    })
    .catch((error) => {
      console.error("Failed to save Spot purchase:", error);
      setMessage("Trade completed, but cloud trade saving failed.");
    });
}

    setMessage(`Bought $${executionAmount} of ${executionCoin}`);


    if (orderType === "LIMIT") {
  setLimitPrice("");
}
 }

function openFuturesPosition(
  side: "LONG" | "SHORT",
  orderLeverage =
    marketMode === "FUTURES" ? offshoreLeverage : 1,
  orderAmount?: number,
  coinbaseFill?: {
    coin: AssetSymbol;
    price: number;
    stopLoss?: number | "";
    takeProfit?: number | "";
  }
) {
  if (!requireSignIn()) return;

  if (coinbaseFill && marketMode !== "COINBASE_FUTURES") {
    return;
  }

  const orderCoin = coinbaseFill?.coin ?? selectedCoin;

  const positionStopLoss =
    coinbaseFill ? coinbaseFill.stopLoss ?? "" : stopLoss;

  const positionTakeProfit =
    coinbaseFill ? coinbaseFill.takeProfit ?? "" : takeProfit;

if (
  marketMode === "COINBASE_FUTURES" &&
  !coinbaseFill &&
  orderType === "LIMIT" &&
  (
    limitPrice === "" ||
    !Number.isFinite(Number(limitPrice)) ||
    Number(limitPrice) <= 0
  )
) {
  setMessage("Enter a valid limit price.");
  return;
}

const executionPrice =
  coinbaseFill?.price ??
  (marketMode === "COINBASE_FUTURES"
    ? orderType === "LIMIT" && limitPrice !== ""
      ? Number(limitPrice)
      : side === "LONG"
        ? topOfBook.bestAsk ?? currentPrice
        : topOfBook.bestBid ?? currentPrice
    : currentPrice);

if (!executionPrice) {
  setMessage("Loading real market price...");
  return;
}

const activeTradeAmount =
  orderAmount ??
  (marketMode === "COINBASE_FUTURES"
    ? coinbaseContracts
    : offshoreTradeAmount);

if (!activeTradeAmount || Number(activeTradeAmount) <= 0) {
  setMessage(
    marketMode === "COINBASE_FUTURES"
      ? "Enter at least 1 contract."
      : "Invalid margin amount."
  );
  return;
}

const margin = Number(activeTradeAmount);

const effectiveLeverage = orderLeverage;

const contractCount =
  marketMode === "COINBASE_FUTURES"
    ? Math.floor(Number(activeTradeAmount))
    : 0;

const requestedPositionSize =
  marketMode === "COINBASE_FUTURES"
    ? 0
    : margin * effectiveLeverage;

const coinbasePosition =
  marketMode === "COINBASE_FUTURES" &&
  contractCount >= 1
    ? buildCoinbaseFuturesPosition(
        orderCoin as keyof typeof COINBASE_FUTURES_PRODUCT_IDS,
        contractCount,
        executionPrice
      )
    : null;

if (
  marketMode === "COINBASE_FUTURES" &&
  !coinbasePosition
) {
setMessage(
  `Enter at least 1 ${orderCoin} futures contract.`
);
  return;
}

const positionSize =
  coinbasePosition?.positionSize ??
  requestedPositionSize;

const coinbaseMarginDetails =
  marketMode === "COINBASE_FUTURES"
    ? getCoinbaseFuturesLiveMarginDetails(
        getFreshCoinbaseMarginRates(orderCoin),
        side,
        positionSize
      )
    : null;

if (
  marketMode === "COINBASE_FUTURES" &&
  !coinbaseMarginDetails
) {
  setMessage("Waiting for current Coinbase margin data.");
  return;
}

const actualMargin =
  coinbaseMarginDetails?.marginRequired ?? margin;

const executionLeverage =
  coinbaseMarginDetails?.effectiveLeverage ??
  effectiveLeverage;

const futuresFeeRate =
  marketMode === "FUTURES"
    ? orderType === "MARKET"
      ? 0.0004
      : 0.0002
    : 0.001;

const entryFee = positionSize * futuresFeeRate;

if (balance < actualMargin + entryFee) {

  setMessage("Not enough balance for margin plus entry fee.");
  return;
}

if (!coinbaseFill && orderType === "LIMIT" && limitPrice !== "") {
  const pendingOrder = {
    coin: orderCoin,
    amount: margin,
    limitPrice: Number(limitPrice),
    side,
    leverage: executionLeverage,
    contractSize: coinbasePosition?.contractSize,
    positionSize: coinbasePosition?.positionSize,
  };

  if (marketMode === "COINBASE_FUTURES") {
    setPendingCoinbaseFuturesLimitOrder({
      ...pendingOrder,
      mode: "COINBASE_FUTURES",
      placedAt: Date.now(),
      stopLoss,
      takeProfit,
    });
  } else {
    setPendingFuturesLimitOrder({
      ...pendingOrder,
      mode: "FUTURES",
    });
  }

  setMessage(
    `Limit ${side} placed for ${orderCoin} at $${Number(limitPrice).toFixed(2)}`
  );

  return;
}

const quantity =
  coinbasePosition?.quantity ??
  positionSize / executionPrice;

const estimatedExitFee =
  positionSize * futuresFeeRate;

const estimatedRoundTripFees =
  entryFee + estimatedExitFee;

const requiredPriceMove =
  quantity > 0
    ? estimatedRoundTripFees / quantity
    : 0;

const breakEvenPrice =
  side === "LONG"
    ? executionPrice + requiredPriceMove
    : executionPrice - requiredPriceMove;

const requiredMovePercent =
  executionPrice > 0
    ? (requiredPriceMove / executionPrice) * 100
    : 0;

const positionId = crypto.randomUUID();

const tradeContext =
  coinbaseFill && orderCoin !== selectedCoin
    ? {
        market: {
          coin: orderCoin,
          timeframe: null,
          entryPrice: executionPrice,
        },
        account: {
          balanceAtEntry: balance,
          marginUsedAtEntry: marginUsed,
          marketMode,
        },
        createdAt: new Date().toISOString(),
      }
    : buildTradeContext();

const maintenanceBuffer = 0.005;

const liquidation =
  coinbaseMarginDetails
    ? getCoinbaseFuturesLiquidationPrice(
        side,
        executionPrice,
        coinbaseMarginDetails.marginRate
      )
    : executionLeverage > 1
      ? side === "LONG"
        ? executionPrice * (1 - 1 / executionLeverage + maintenanceBuffer)
        : executionPrice * (1 + 1 / executionLeverage - maintenanceBuffer)
      : null;

  setBalance((prev) => prev - actualMargin - entryFee);
  setMarginUsed((prev) => prev + actualMargin);

setFuturesPositions((prev) => [
  {
    id: positionId,
    marketMode,
    coin: orderCoin,
    side,
margin: actualMargin,
leverage: executionLeverage,
selectedLeverage: executionLeverage,
marginSession:
  coinbaseMarginDetails?.session ?? null,
entryFee,
estimatedExitFee,
estimatedRoundTripFees,

positionSize,
quantity,

contracts:
  marketMode === "COINBASE_FUTURES"
    ? contractCount
    : null,

contractSize:
  marketMode === "COINBASE_FUTURES"
    ? coinbasePosition?.contractSize ?? null
    : null,

entryPrice: executionPrice,
breakEvenPrice,
requiredPriceMove,
requiredMovePercent,

liquidationPrice: liquidation,

    balanceAtEntry: balance,

    stopLoss:
      positionStopLoss !== ""
        ? Number(positionStopLoss)
        : null,

    takeProfit:
      positionTakeProfit !== ""
        ? Number(positionTakeProfit)
        : null,

tradeContext,

    time: new Date().toLocaleTimeString(),
  },
  ...prev,
]);

setFuturesPositionManagement((prev) => ({
  ...prev,
  [positionId]: {
    openedAt: new Date().toISOString(),

    highestUnrealizedPnl: 0,
    lowestUnrealizedPnl: 0,

    highestUnrealizedPercent: 0,
    lowestUnrealizedPercent: 0,
  },
}));

setFuturesHistory((prev) => [
  {
    id: positionId,
    marketMode,
    coin: orderCoin,
    side,
    margin: actualMargin,
    leverage: executionLeverage,

positionSize,

quantity,

contracts:
  marketMode === "COINBASE_FUTURES"
    ? contractCount
    : null,

contractSize:
  marketMode === "COINBASE_FUTURES"
    ? coinbasePosition?.contractSize ?? null
    : null,

entryPrice: executionPrice,

    liquidationPrice: liquidation,

    balanceAtEntry: balance,

    stopLoss:
      positionStopLoss !== ""
        ? Number(positionStopLoss)
        : null,

    takeProfit:
      positionTakeProfit !== ""
        ? Number(positionTakeProfit)
        : null,

tradeContext,

    pnl: null,

    status: "OPEN",

    time: new Date().toLocaleTimeString(),
  },
  ...prev,
]);

  setMessage(
  `${side} ${orderCoin} opened with ${marketMode === "COINBASE_FUTURES" ? executionLeverage.toFixed(2) : executionLeverage}x leverage`
);


}

function sellCoin() {
  if (!requireSignIn()) return;

  if (!currentPrice) {
    setMessage("Loading real market price...");
    return;
  }

  if (
    orderType === "LIMIT" &&
    limitPrice !== ""
  ) {
    setPendingLimitOrder({
      coin: selectedCoin,
      amount: positions[selectedCoin] * currentPrice,
      limitPrice: Number(limitPrice),
      side: "SELL",
      mode: "SPOT",
    });

    setMessage(
      `Limit sell order placed for ${selectedCoin} at $${Number(limitPrice).toFixed(2)}`
    );

    return;
  }

  closeSpotPosition({
    coin: selectedCoin,
    quantity: positions[selectedCoin],
    currentPrice,
    reason: "MANUAL",
  });
}

function resetAccount() {
  if (!requireSignIn()) return;

  setBalance(startingBalance);
  setPositions(emptyPositions);
  setAveragePrices(emptyPositions);
  setSpotPositionFacts({});
  setSpotPositionManagement({});
  setSpotRiskSettings({});
  setTrades([]);
  setMarginUsed(0);
  setFuturesPositions([]);
  setFuturesPositionManagement({});
  setFuturesHistory([]);
  resetStockTrading();
  setTradeAmount("");
  setOffshoreTradeAmount("");
  setStockTradeAmount("");
setCoinbaseContracts("");
  setTakeProfit("");
  setStopLoss("");
  setLimitPrice("");
setPendingLimitOrder(null);
setPendingFuturesLimitOrder(null);
setPendingCoinbaseFuturesLimitOrder(null);
setOrderType("MARKET");
setOffshoreLeverage(1);

  setMessage("Practice account reset.");
localStorage.removeItem(`tradenestx-simulator-session-${user?.id}`);
if (user && isPaid) {
  fetch("/api/simulator-portfolio", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "RESET_PORTFOLIO",
      expectedUserId: user.id,
    }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Portfolio reset failed");
      }
    })
    .catch((error) => {
      console.error("Failed to reset cloud portfolio:", error);
      setMessage("Practice account reset, but cloud portfolio reset failed.");
    });

  fetch("/api/simulator-trades", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "RESET_TRADES",
      expectedUserId: user.id,
    }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Trade history reset failed");
      }
    })
    .catch((error) => {
      console.error("Failed to reset cloud trade history:", error);
      setMessage("Practice account reset, but cloud trade history reset failed.");
    });
}
}

const portfolioValue =
  balance +
  Object.entries(positions).reduce((total, [symbol, qty]) => {
    const price = prices[symbol as AssetSymbol];

    if (!price) return total;

    return total + Number(qty) * price;
  }, 0);

const stockPortfolioValue =
  balance +
  Object.entries(stockPositions).reduce((total, [symbol, qty]) => {
    const price = stockPrices[symbol as StockSymbol];
    if (!price) return total;
    return total + Number(qty) * price;
  }, 0);

const spotUnrealizedPnl = Object.entries(positions).reduce(
  (total, [coin, qty]) => {
    const asset = coin as AssetSymbol;
    const current = prices[asset];
    const entry = averagePrices[asset];

    if (!current || !entry || Number(qty) <= 0) return total;
    return total + (current - entry) * Number(qty);
  },
  0
);

const stockUnrealizedPnl = Object.entries(stockPositions).reduce(
  (total, [symbol, qty]) => {
    const stock = symbol as StockSymbol;
    const current = stockPrices[stock];
    const entry = stockAveragePrices[stock];

    if (!current || !entry || Number(qty) <= 0) return total;
    return total + (current - entry) * Number(qty);
  },
  0
);

const futuresUnrealizedPnl = futuresPositions.reduce((total, position) => {
  const positionMarketMode = position.marketMode ?? "FUTURES";

  if (positionMarketMode !== marketMode) return total;

  const current = prices[position.coin as AssetSymbol];

  if (!current) return total;

  const pnl =
    position.side === "LONG"
      ? (current - position.entryPrice) * position.quantity
      : (position.entryPrice - current) * position.quantity;

  return total + pnl;
}, 0);

const accountEquity =
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
    ? balance + marginUsed + futuresUnrealizedPnl
    : marketMode === "STOCKS"
    ? stockPortfolioValue
    : portfolioValue;
const accountValue = accountEquity;

const totalPnl = accountValue - startingBalance;

const totalPnlPercent =
  (totalPnl / startingBalance) * 100;

  function pnlColor(value: number) {
    return value >= 0 ? "text-green-400" : "text-red-400";
  }

const activePendingOrder =
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
    ? pendingFuturesLimitOrder?.mode === marketMode
      ? pendingFuturesLimitOrder
      : null
    : pendingLimitOrder;

const watchlist = marketMode === "STOCKS"
  ? STOCK_WATCHLIST.map((stock) => ({ ...stock, price: stockPrices[stock.symbol] }))
  : WATCHLIST
      .filter(
        (coin) =>
          marketMode !== "COINBASE_FUTURES" ||
          Object.prototype.hasOwnProperty.call(
            COINBASE_FUTURES_PRODUCT_IDS,
            coin.symbol
          )
      )
      .map((coin) => ({ ...coin, price: prices[coin.symbol] }));

const clearTemporaryGabyHighlights = () => {
  setGabyAnnotations([]);
  setGabyScenarioArrows([]);
  setGabyAreaHighlights([]);

  setGabyDynamicDrawingState({
    chartKey: dynamicChartKey,
    highlights: [],
  });
};

const activeAnnotationTypes = Array.from(
  new Set<GabyAnnotationKey>(
    gabyChartHighlights.flatMap(({ type }) =>
      type === "SUPPORT" ||
      type === "RESISTANCE" ||
      type === "TRENDLINE"
        ? [type]
        : []
    )
  )
);

const visiblePinnedIds = new Set(
  activePinnedGabyChartHighlights.map(
    (highlight) => highlight.id
  )
);

const chartHighlightState = {
  visible: gabyChartHighlights.length > 0,

  engineHighlights: gabyChartHighlights
    .filter((highlight) => highlight.type !== "DYNAMIC")
    .map((highlight) => ({
      ...highlight,
      pinned: visiblePinnedIds.has(highlight.id),
    })),

  dynamicDrawings: gabyChartHighlights
    .filter((highlight) => highlight.type === "DYNAMIC")
    .map((highlight) => ({
      ...highlight,
      pinned: visiblePinnedIds.has(highlight.id),
    })),

  pinned: gabyChartHighlights.some(
    (highlight) => visiblePinnedIds.has(highlight.id)
  ),

  type:
    activeAnnotationTypes.length === 1
      ? activeAnnotationTypes[0]
      : null,

  price: null,

pinnedHighlights: activePinnedGabyChartHighlights
  .filter(
    (
      highlight
    ): highlight is Extract<
      GabyChartHighlight,
      { type: "SUPPORT" | "RESISTANCE" }
    > =>
      highlight.type === "SUPPORT" ||
      highlight.type === "RESISTANCE"
  )
  .map((highlight) => ({
    id: highlight.id,
    type: highlight.type,
    low: highlight.low,
    high: highlight.high,
  })),
};

return (
    <>
      <Navbar />

      <main className="page-shell selection:bg-cyan-500/30 !pt-0">

<div className="mt-1 grid min-w-0 w-full grid-cols-1 gap-2 px-1 xl:mt-2 xl:gap-3 xl:px-6 xl:grid-cols-[220px_minmax(0,1fr)_270px]">

<WatchlistPanel
  mobileView={mobileView}
  tourStep={tourStep}
  selectedCoin={selectedSymbol}
  setSelectedCoin={handleSelectSymbol}
  
  watchlist={watchlist}
  previousPrices={marketMode === "STOCKS" ? previousStockPrices : previousPrices}
  priceChanges24h={priceChanges24h}
  searchTerm={searchTerm}
  setSearchTerm={setSearchTerm}
  marketMode={marketMode}
  setMarketMode={setMarketMode}
  showMarketMenu={showMarketMenu}
  setShowMarketMenu={setShowMarketMenu}
  setActiveBottomTab={setActiveBottomTab}
  setMobileView={setMobileView}
  chartInstanceRef={chartInstanceRef}
  chartRef={chartRef}
  
  showGabyHint={showGabyHint}
  onAskGaby={openSimulatorGaby}
/>

<ChartWorkspace
reviews={tradeReviews}
  mobileView={mobileView}
  setMobileView={setMobileView}
    searchTerm={searchTerm}
  setSearchTerm={setSearchTerm}
  watchlist={watchlist}
setSelectedCoin={handleSelectSymbol}
  selectedCoin={selectedSymbol}
  currentPrice={currentPrice}
  priceChange24h={
    marketMode === "STOCKS"
      ? null
      : priceChanges24h[selectedCoin] ?? null
  }
  priceHigh24h={
    marketMode === "STOCKS"
      ? null
      : priceHighs24h[selectedCoin] ?? null
  }
  priceLow24h={
    marketMode === "STOCKS"
      ? null
      : priceLows24h[selectedCoin] ?? null
  }
  marketMode={marketMode}
  selectedTimeframe={selectedTimeframe}
  setSelectedTimeframe={setSelectedTimeframe}
now={now}
stockMarketOpen={stockMarketOpen}
stockNextOpen={stockNextOpen}
indicatorPanel={indicatorPanel}
  setIndicatorPanel={setIndicatorPanel}
  chartInstanceRef={chartInstanceRef}
  candleSeriesRef={candleSeriesRef}
  chartRef={chartRef}
  manualHorizontalLines={manualHorizontalLines}
  horizontalLineDeletePosition={horizontalLineDeletePosition}
  onDeleteHorizontalLine={handleDeleteHorizontalLine}
  onSaveHorizontalLineLabel={handleSaveHorizontalLineLabel}
onStartHorizontalLineLabelEdit={handleStartHorizontalLineLabelEdit}
onSetHorizontalLineLabelPosition={handleSetHorizontalLineLabelPosition}
  trendLineDeletePosition={trendLineDeletePosition}
  onDeleteTrendLine={handleDeleteTrendLine}
  fibonacciDeletePosition={fibonacciDeletePosition}
  onDeleteFibonacci={handleDeleteFibonacci}
  fibonacciDrawingsRef={fibonacciDrawingsRef}
  pendingFibonacciPointRef={pendingFibonacciPointRef}
  priceRangeDrawings={priceRangeDrawings}
  priceRangePreview={priceRangePreview}
  priceRangeDeletePosition={priceRangeDeletePosition}
  onDeletePriceRange={handleDeletePriceRange}
  onDeletePriceRangeById={handleDeletePriceRangeById}
  history={history}
  onDrawingToolsChange={handleDrawingToolsChange}
  onAskGaby={openSimulatorGaby}
  gabyChartHighlights={gabyChartHighlights}
  tourStep={tourStep}
/>

{showSimulatorGaby && (
  <>
<div
  ref={mobileGabyRef}
  className="relative z-50 mt-3 w-full xl:fixed xl:bottom-[72px] xl:left-[24px] xl:mt-0 xl:w-[400px]"
>
<GabySimulatorCoach
  key={user?.id || "guest"}
  userId={user?.id || ""}
  isPaid={isPaid}
  experimentMessages={experimentMessages}
  setExperimentMessages={setExperimentMessages}
  onConversationEnd={clearTemporaryGabyHighlights}
  onClose={() => {
    clearTemporaryGabyHighlights();
    setShowSimulatorGaby(false);
  }}
  traderDevelopmentEngines={traderDevelopmentEngines}
  normalizedTradeReviews={normalizedTradeReviews}
mode={marketMode}
selectedCoin={selectedSymbol}
trades={trades}
futuresHistory={futuresHistory.filter((trade) => {
  const tradeMarketMode = trade.marketMode ?? "FUTURES";

  return tradeMarketMode === marketMode;
})}
stockHistory={stockHistory}
setFuturesHistory={setFuturesHistory}
setTrades={setTrades}
  positions={positions}
  spotPositionFacts={spotPositionFacts}
  futuresPositions={futuresPositions.filter((position) => {
  const positionMarketMode = position.marketMode ?? "FUTURES";

  return positionMarketMode === marketMode;
})}
  futuresPositionManagement={futuresPositionManagement}
  experimentPortfolioContext={{
    positions,
    spotPositionFacts,
    futuresPositions,
    futuresPositionManagement,
    stockPositions,
    stockAveragePrices,
    stockPrices,
  }}
  experimentFuturesHistory={futuresHistory}
  balance={balance}
  marginUsed={marginUsed}
  marketIntelligence={marketIntelligence}
  marketAnalysisSummary={marketAnalysisSummary}
  movingAverageAnalysis={movingAverageAnalysis}
  currentEntryQuality={currentEntryQuality}
  selectedTimeframe={selectedTimeframe}
  currentPrice={currentPrice}
  priceChange24h={
    marketMode === "STOCKS"
      ? null
      : priceChanges24h[selectedCoin] ?? null
  }
  priceHigh24h={
    marketMode === "STOCKS"
      ? null
      : priceHighs24h[selectedCoin] ?? null
  }
  priceLow24h={
    marketMode === "STOCKS"
      ? null
      : priceLows24h[selectedCoin] ?? null
  }
  history={history}
  priceLocation={priceLocation}
  detectedTrendline={detectedTrendline}
  getManualDrawingContext={() => ({
    selectedDrawingTools: [...selectedDrawingTools],
    manualHorizontalLines: manualHorizontalLines ?? [],
    manualTrendLines: trendLinesRef.current.map((line) => ({
      id: line.id,
      start: line.start,
      end: line.end,
    })),
    manualFibonacciDrawings: fibonacciDrawingsRef.current.map((drawing) => ({
      id: drawing.id,
      start: drawing.start,
      end: drawing.end,
      levels: drawing.levels.map((level) => ({
        ratio: level.ratio,
        price: level.price,
      })),
    })),
    manualPriceRangeMeasurements: priceRangeDrawings ?? [],
  })}
  chartHighlightState={chartHighlightState}
  infoPanelContent={infoPanelContent}

onAnalysisComplete={(subject) => {
  if (subject === "DIRECTION") {
    setGabyAnnotations([
      "SUPPORT",
      "RESISTANCE",
      "TRENDLINE",
    ]);
} else if (
  subject === "SUPPORT" ||
  subject === "RESISTANCE"
) {
  return;
}
}}

onInfoPanelCommand={(command) => {
  if (!command || command.action === "NONE") return;

  if (command.action === "CLOSE") {
    setInfoPanelContent(null);
    return;
  }

  if (command.action === "SHOW") {
    const content = command.content ?? command;

    setInfoPanelContent({
      type: content.type,
      title: content.title || "Gaby Info",
      subtitle: content.subtitle,
      image: content.image,
      description: content.description,
      visual: content.visual,
      sections: content.sections,
      sourceUrl: content.sourceUrl,
      data: content.data,
    });
  }
}}

onChartCommand={(command) => {
  const action = command?.action;
  const target = command?.target;

  if (action && action !== "NONE") {
    if (window.innerWidth < 1280 && mobileView !== "TRADE") {
      setMobileView("TRADE");
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (window.scrollY > 0) {
          window.scrollTo({
            top: 0,
            behavior: "smooth",
          });
        }
      });
    });
  }

  if (action === "PIN" && target === "DYNAMIC") {
    if (!Array.isArray(command.ids)) {
      return;
    }

    const ids = new Set<string>(command.ids);

    const selected = gabyDynamicHighlights.filter(
      (highlight) => ids.has(highlight.id)
    );

    if (selected.length === 0) return;

    setPinnedGabyChartHighlights((prev) => {
      const existingIds = new Set(
        prev
          .filter(
            (highlight) =>
              highlight.chartKey === dynamicChartKey
          )
          .map((highlight) => highlight.id)
      );

      return [
        ...prev,

        ...selected
          .filter(
            (highlight) =>
              !existingIds.has(highlight.id)
          )
          .map((highlight) => ({
            ...highlight,
            chartKey: dynamicChartKey,
          })),
      ];
    });

    setGabyDynamicDrawingState((prev) => {
      if (prev.chartKey !== dynamicChartKey) {
        return prev;
      }

      return {
        ...prev,
        highlights: prev.highlights.filter(
          (highlight) => !ids.has(highlight.id)
        ),
      };
    });

    return;
  }

  if (action === "DRAW" && target === "DYNAMIC") {
    if (
      !Array.isArray(command.drawings) ||
      command.drawings.length === 0 ||
      command.drawings.length > 30
    ) {
      return;
    }

    const newHighlights: Extract<
      GabyChartHighlight,
      { type: "DYNAMIC" }
    >[] = command.drawings.map(
      (drawing: GabyChartDrawing) => ({
        id: crypto.randomUUID(),
        type: "DYNAMIC",
        drawing,
      })
    );

    setGabyDynamicDrawingState((prev) => ({
      chartKey: dynamicChartKey,

      highlights:
        command.mode === "APPEND" &&
        prev.chartKey === dynamicChartKey
          ? [...prev.highlights, ...newHighlights].slice(-30)
          : newHighlights,
    }));

    const chart = chartInstanceRef.current;

    if (chart) {
      const timeScale = chart.timeScale();
      const visibleRange =
        timeScale.getVisibleLogicalRange();

      const plotWidth = timeScale.width();

      if (visibleRange && plotWidth > 0) {
        const drawingPoints = newHighlights.flatMap(
          ({ drawing }) => {
            switch (drawing.kind) {
              case "PATH":
                return drawing.points;

              case "ZONE":
                return [drawing.start, drawing.end];

              case "LABEL":
              case "MARKER":
                return [drawing.point];

              default:
                return [];
            }
          }
        );

        const logicalPoints: number[] = [];

        for (const point of drawingPoints) {
          const x = timeScale.timeToCoordinate(
            Math.floor(point.time / 1000) as any
          );

          if (x == null) continue;

          const logical =
            timeScale.coordinateToLogical(x);

          if (logical == null) continue;

          logicalPoints.push(
            Number(logical) + (point.futureBars ?? 0)
          );
        }

        if (
          logicalPoints.length === 0 &&
          history.length > 0
        ) {
          const time = Number(
            history[history.length - 1].time
          );

          const x = timeScale.timeToCoordinate(
            Math.floor(
              time < 100000000000
                ? time
                : time / 1000
            ) as any
          );

          if (x != null) {
            const logical =
              timeScale.coordinateToLogical(x);

            if (logical != null) {
              logicalPoints.push(Number(logical));
            }
          }
        }

        if (logicalPoints.length > 0) {
          const first = Math.min(...logicalPoints);
          const last = Math.max(...logicalPoints);

          const currentSpan =
            visibleRange.to - visibleRange.from;

          const legendWidth = Math.min(
            300,
            Math.floor(plotWidth * 0.42)
          );

          const reservedWidth = legendWidth + 40;

          const usableFraction = Math.max(
            0.15,
            (plotWidth - reservedWidth - 24) /
              plotWidth
          );

          const safeLeft =
            visibleRange.from +
            currentSpan * (24 / plotWidth);

          const safeRight =
            visibleRange.to -
            currentSpan * (reservedWidth / plotWidth);

          if (
            first < safeLeft ||
            last > safeRight
          ) {
            const span = Math.max(
              currentSpan,
              (last - first) / usableFraction
            );

            let to =
              last +
              span * (reservedWidth / plotWidth);

            let from = to - span;

            if (from < 0) {
              from = 0;

              to = Math.max(
                to,
                last /
                  Math.max(
                    0.15,
                    1 - reservedWidth / plotWidth
                  )
              );
            }

            timeScale.setVisibleLogicalRange({
              from,
              to,
            });
          }
        }
      }
    }

    return;
  }

  if (action === "REMOVE" && target === "HIGHLIGHT") {
    const ids = new Set<string>(
      Array.isArray(command.ids) ? command.ids : []
    );

    if (
      ids.size === 0 ||
      [...ids].some(
        (id) =>
          !gabyChartHighlights.some(
            (highlight) => highlight.id === id
          )
      )
    ) {
      return;
    }

    if (ids.has(liveTrendlineId)) {
      setGabyAnnotations((prev) =>
        prev.filter((item) => item !== "TRENDLINE")
      );


    }

    setGabyDynamicDrawingState((prev) =>
      prev.chartKey !== dynamicChartKey
        ? prev
        : {
            ...prev,
            highlights: prev.highlights.filter(
              (highlight) => !ids.has(highlight.id)
            ),
          }
    );

    setPinnedGabyChartHighlights((prev) =>
      prev.filter(
        (highlight) =>
          highlight.chartKey !== dynamicChartKey ||
          !ids.has(highlight.id)
      )
    );

    setGabyAreaHighlights((prev) =>
      prev.filter((highlight) => !ids.has(highlight.id))
    );

    setGabyScenarioArrows((prev) =>
      prev.filter((highlight) => !ids.has(highlight.id))
    );

    setRemovedGabyHighlightState((prev) => ({
      chartKey: dynamicChartKey,
      ids: Array.from(
        new Set([
          ...(prev.chartKey === dynamicChartKey
            ? prev.ids
            : []),
          ...ids,
        ])
      ),
    }));

    return;
  }

  if (action === "REMOVE" && target === "DYNAMIC") {
    const ids = Array.isArray(command.ids)
      ? new Set<string>(command.ids)
      : null;

    setGabyDynamicDrawingState((prev) => {
      if (prev.chartKey !== dynamicChartKey) {
        return prev;
      }

      return {
        ...prev,
        highlights: ids
          ? prev.highlights.filter(
              (highlight) => !ids.has(highlight.id)
            )
          : [],
      };
    });

    setPinnedGabyChartHighlights((prev) =>
      prev.filter((highlight) => {
        if (
          highlight.type !== "DYNAMIC" ||
          highlight.chartKey !== dynamicChartKey
        ) {
          return true;
        }

        return ids
          ? !ids.has(highlight.id)
          : false;
      })
    );

    return;
  }

  if (action === "SHOW" && target === "AREA") {
    const low = command?.low;
    const high = command?.high;

    if (
      typeof low !== "number" ||
      typeof high !== "number" ||
      !Number.isFinite(low) ||
      !Number.isFinite(high) ||
      low <= 0 ||
      high < low
    ) {
      return;
    }

    const startTime = command?.startTime;
    const endTime = command?.endTime;

    if (startTime != null || endTime != null) {
      if (
        !Number.isFinite(startTime) ||
        !Number.isFinite(endTime) ||
        startTime > endTime ||
        !history.some((c) => Number(c.time) === startTime) ||
        !history.some((c) => Number(c.time) === endTime)
      ) {
        return;
      }
    }

    setGabyAreaHighlights([
      {
        id: `gaby-area-${Date.now()}`,
        type: "AREA",
        low,
        high,
        startTime: startTime ?? undefined,
        endTime: endTime ?? undefined,
        label: command?.label,
      },
    ]);

    return;
  }

  if (action === "SCENARIO_ARROW") {
    const direction = command?.direction;

    if (direction !== "UP" && direction !== "DOWN") {
      return;
    }

    const levels =
      direction === "DOWN"
        ? marketIntelligence?.supportLevels
        : marketIntelligence?.resistanceLevels;

    if (!levels || levels.length < 2 || history.length === 0) {
      return;
    }

    const prices = levels
      .map((zone) => (zone.low + zone.high) / 2)
      .filter((price) => Number.isFinite(price));

    const priceNow = Number(currentPrice);

    if (!Number.isFinite(priceNow) || priceNow <= 0) {
      return;
    }

    const orderedPrices = [...new Set(prices)]
      .filter((price) =>
        direction === "DOWN"
          ? price < priceNow
          : price > priceNow
      )
      .sort((a, b) =>
        direction === "DOWN" ? b - a : a - b
      );

    const startPrice =
      Number.isFinite(Number(command?.startPrice)) &&
      Number(command?.startPrice) > 0
        ? Number(command.startPrice)
        : orderedPrices[0];

    const targetPrice =
      Number.isFinite(Number(command?.targetPrice)) &&
      Number(command?.targetPrice) > 0
        ? Number(command.targetPrice)
        : orderedPrices[1];

    if (startPrice == null || targetPrice == null) {
      return;
    }

    if (
      direction === "DOWN"
        ? targetPrice >= startPrice
        : targetPrice <= startPrice
    ) {
      return;
    }

    const latestCandle = history[history.length - 1];
    const startTime = Number(latestCandle.time);
    const timeframeMs = getTimeframeMs(selectedTimeframe);

    if (!Number.isFinite(startTime)) {
      return;
    }

    const endTime = startTime + timeframeMs * 5;

    setGabyAnnotations([]);

    setGabyScenarioArrows([
      {
        id: `gaby-scenario-${selectedSymbol}-${selectedTimeframe}`,
        type: "SCENARIO_ARROW",
        direction,
        startTime,
        startPrice,
        endTime,
        targetPrice,
        label:
          direction === "DOWN"
            ? "If support breaks"
            : "If resistance breaks",
      },
    ]);

    return;
  }

  const count =
    Number(command?.count) > 0
      ? Math.floor(Number(command.count))
      : 1;

const targets: GabyAnnotationKey[] =
  target === "BOTH"
    ? ["SUPPORT", "RESISTANCE"]
    : target === "SUPPORT" ||
      target === "RESISTANCE" ||
      target === "TRENDLINE"
    ? [target]
    : [];

if (action === "CLEAR") {
  setRemovedGabyHighlightState({
    chartKey: dynamicChartKey,
    ids: [],
  });

  setGabyAnnotations([]);

  setPinnedGabyChartHighlights((prev) =>
    prev.filter(
      (highlight) =>
        highlight.chartKey !== dynamicChartKey
    )
  );
  setGabyAreaHighlights([]);
  setGabyScenarioArrows([]);

  setGabyDynamicDrawingState({
    chartKey: dynamicChartKey,
    highlights: [],
  });

  return;
}

if (action === "REMOVE" && target === "AREA") {
  setGabyAreaHighlights([]);
  return;
}

if (action === "REMOVE") {
  setGabyAnnotations((prev) =>
    prev.filter((item) => !targets.includes(item))
  );



const removeIndex =
  command?.index != null
    ? Math.max(0, Number(command.index))
    : gabyAnnotationIndex;

setPinnedGabyChartHighlights((prev) =>
  prev.filter((highlight) => {
    if (highlight.chartKey !== dynamicChartKey) {
      return true;
    }

    if (target === "SUPPORT") {
      return (
        highlight.id !==
        `pinned-support-${dynamicChartKey}-${removeIndex}`
      );
    }

    if (target === "RESISTANCE") {
      return (
        highlight.id !==
        `pinned-resistance-${dynamicChartKey}-${removeIndex}`
      );
    }

    return true;
  })
);

  return;
}

if (action === "PIN") {
  const pinIndex =
    command?.index != null
      ? Math.max(0, Number(command.index))
      : gabyAnnotationIndex;

  setPinnedGabyChartHighlights((prev) => {
    const next = [...prev];

    if (target === "SUPPORT" || target === "BOTH") {
      const zone =
        marketIntelligence?.supportLevels?.[pinIndex];

      if (zone) {
        const id =
          `pinned-support-${dynamicChartKey}-${pinIndex}`;

        if (!next.some((item) => item.id === id)) {
          next.push({
            id,
            type: "SUPPORT",
            chartKey: dynamicChartKey,
            low: zone.low,
            high: zone.high,
          });
        }
      }
    }

    if (target === "RESISTANCE" || target === "BOTH") {
      const zone =
        marketIntelligence?.resistanceLevels?.[pinIndex];

      if (zone) {
        const id =
          `pinned-resistance-${dynamicChartKey}-${pinIndex}`;

        if (!next.some((item) => item.id === id)) {
          next.push({
            id,
            type: "RESISTANCE",
            chartKey: dynamicChartKey,
            low: zone.low,
            high: zone.high,
          });
        }
      }
    }

    return next;
  });

  return;
}

if (action === "SHOW" && target === "ENGINE_HIGHLIGHTS") {
  if (
    !Array.isArray(command.targets) ||
    command.targets.length < 1 ||
    command.targets.length > 3 ||
    !command.targets.every(
      (item: unknown) =>
        item === "SUPPORT" ||
        item === "RESISTANCE" ||
        item === "TRENDLINE"
    )
  ) {
    return;
  }

  const selectedTargets = Array.from(
    new Set<GabyAnnotationKey>(command.targets)
  );

  const index = command.index ?? 0;
  const selectedCount = command.count ?? 1;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    !Number.isInteger(selectedCount) ||
    selectedCount < 1 ||
    (selectedTargets.includes("TRENDLINE") && !detectedTrendline) ||
    (selectedTargets.includes("SUPPORT") &&
      index + selectedCount >
        (marketIntelligence?.supportLevels?.length ?? 0)) ||
    (selectedTargets.includes("RESISTANCE") &&
      index + selectedCount >
        (marketIntelligence?.resistanceLevels?.length ?? 0))
  ) {
    return;
  }

  setRemovedGabyHighlightState({
    chartKey: dynamicChartKey,
    ids: [],
  });

  setGabyAnnotationIndex(index);
  setGabyAnnotationCount(selectedCount);
  setGabyAnnotations(selectedTargets);

  return;
}

if (action === "SHOW" && target === "TRENDLINE") {
  setRemovedGabyHighlightState((prev) => ({
    chartKey: dynamicChartKey,
    ids:
      prev.chartKey === dynamicChartKey
        ? prev.ids.filter((id) => id !== liveTrendlineId)
        : [],
  }));

  setGabyAnnotations((prev) =>
    prev.includes("TRENDLINE")
      ? prev
      : [...prev, "TRENDLINE"]
  );

  return;
}

if (action === "SHOW") {
  setRemovedGabyHighlightState({
    chartKey: dynamicChartKey,
    ids: [],
  });

  setGabyScenarioArrows([]);

  const availableCount =
    target === "RESISTANCE"
      ? marketIntelligence?.resistanceLevels?.length ?? 0
      : target === "SUPPORT"
      ? marketIntelligence?.supportLevels?.length ?? 0
      : target === "BOTH"
      ? Math.max(
          marketIntelligence?.supportLevels?.length ?? 0,
          marketIntelligence?.resistanceLevels?.length ?? 0
        )
      : count;

  setGabyAnnotationCount(
    count >= availableCount && availableCount > 0
      ? availableCount
      : count
  );

setGabyAnnotationIndex(
  Math.max(0, Number(command?.index) || 0)
);

setGabyAnnotations(targets);
}
}}

/>
    </div>
  </>
)}

<div
  className={`flex-col gap-2 xl:col-span-1 xl:flex xl:h-[690px] ${
    mobileView === "ORDER" ? "flex" : "hidden xl:flex"
  }`}
>

    <AccountSummaryCard
  marketMode={marketMode}
balance={balance}
spotUnrealizedPnl={spotUnrealizedPnl}
stockUnrealizedPnl={stockUnrealizedPnl}
futuresUnrealizedPnl={futuresUnrealizedPnl}
  totalPnlPercent={totalPnlPercent}
  tourStep={tourStep}
/>      

{marketMode === "COINBASE_FUTURES" ? (
  <CoinbaseFuturesTradingPanel
    mobileView={mobileView}
  setMobileView={setMobileView}
    selectedCoin={selectedCoin} currentPrice={currentPrice}
    tradeAmount={coinbaseContracts}
setTradeAmount={setCoinbaseContracts}
    marginRates={getFreshCoinbaseMarginRates(selectedCoin)}
    orderType={orderType} setOrderType={setOrderType}
    limitPrice={limitPrice} setLimitPrice={setLimitPrice}
    takeProfit={takeProfit} setTakeProfit={setTakeProfit}
    stopLoss={stopLoss} setStopLoss={setStopLoss}
    balance={balance} bestBid={topOfBook.bestBid}
    bestAsk={topOfBook.bestAsk} mid={topOfBook.mid}
    message={message} openFuturesPosition={openFuturesPosition}
resetAccount={() => setShowResetModal(true)}
  />
) : marketMode === "SPOT" ? (
  <SpotTradingPanel
    setMobileView={setMobileView}
    tourStep={tourStep}
    tradeAmount={tradeAmount}
    setTradeAmount={setTradeAmount}
    takeProfit={takeProfit}
    setTakeProfit={setTakeProfit}
    stopLoss={stopLoss}
    setStopLoss={setStopLoss}
    orderType={orderType}
    setOrderType={setOrderType}
    limitPrice={limitPrice}
    setLimitPrice={setLimitPrice}
    selectedCoin={selectedSymbol}
    currentPrice={currentPrice}
    balance={balance}
    message={message}
    buyCoin={buyCoin}
    sellCoin={sellCoin}
    setShowResetModal={setShowResetModal}
  />
) : marketMode === "FUTURES" ? (
  <OffshoreFuturesTradingPanel
    setMobileView={setMobileView}
    tourStep={tourStep}
    tradeAmount={offshoreTradeAmount}
    setTradeAmount={setOffshoreTradeAmount}
    takeProfit={takeProfit}
    setTakeProfit={setTakeProfit}
    stopLoss={stopLoss}
    setStopLoss={setStopLoss}
    orderType={orderType}
    setOrderType={setOrderType}
    limitPrice={limitPrice}
    setLimitPrice={setLimitPrice}
    selectedCoin={selectedSymbol}
    currentPrice={currentPrice}
    leverage={offshoreLeverage}
    setLeverage={setOffshoreLeverage}
    showLeverageMenu={showLeverageMenu}
    setShowLeverageMenu={setShowLeverageMenu}
    balance={balance}
    estimatedLongLiquidation={estimatedLongLiquidation}
    estimatedShortLiquidation={estimatedShortLiquidation}
    feeRate={feeRate}
    message={message}
    openFuturesPosition={openFuturesPosition}
    setPositionType={setPositionType}
    setShowResetModal={setShowResetModal}
  />
) : (
  <StockTradingPanel
    setMobileView={setMobileView}
    tourStep={tourStep}
    tradeAmount={stockTradeAmount}
    setTradeAmount={setStockTradeAmount}
    takeProfit={takeProfit}
    setTakeProfit={setTakeProfit}
    stopLoss={stopLoss}
    setStopLoss={setStopLoss}
    orderType={orderType}
    setOrderType={setOrderType}
    limitPrice={limitPrice}
    setLimitPrice={setLimitPrice}
    selectedCoin={selectedSymbol}
    currentPrice={currentPrice}
    balance={balance}
    message={message}
    buyCoin={buyStock}
    sellCoin={sellStock}
    setShowResetModal={setShowResetModal}
  />
)}

</div>

<PortfolioPanel
  mobileView={mobileView}
  tourStep={tourStep}
>
  
<PortfolioTabs
  activeBottomTab={activeBottomTab}
  setActiveBottomTab={setActiveBottomTab}
  marketMode={marketMode}
/>

{activeBottomTab === "POSITIONS" && (
<PortfolioPositions
  marketMode={marketMode}
  positions={positions}
  futuresPositions={futuresPositions.filter((position) => {
  const positionMarketMode = position.marketMode ?? "FUTURES";

  return positionMarketMode === marketMode;
})}
  futuresPositionManagement={futuresPositionManagement}
  prices={prices}
  averagePrices={averagePrices}
  stockPositions={stockPositions}
stockPrices={stockPrices}
stockAveragePrices={stockAveragePrices}
closeStockPosition={closeStockPosition}
  spotRiskSettings={spotRiskSettings}
  closeSpotPosition={closeSpotPosition}
  closeFuturesPosition={closeFuturesPosition}
  setMessage={setMessage}
/>
)}

{activeBottomTab === "HISTORY" && (
<PortfolioHistory
  marketMode={marketMode}
  trades={trades}
  futuresHistory={futuresHistory.filter((trade) => {
  const tradeMarketMode = trade.marketMode ?? "FUTURES";

  return tradeMarketMode === marketMode;
})}
  stockHistory={stockHistory}
/>
)}

{activeBottomTab === "ORDERS" && (
  <PortfolioOrders
    marketMode={marketMode}
    pendingLimitOrder={pendingLimitOrder}
    pendingFuturesLimitOrder={
  marketMode === "COINBASE_FUTURES"
    ? pendingCoinbaseFuturesLimitOrder
    : marketMode === "FUTURES"
    ? pendingFuturesLimitOrder
    : null
}
    setPendingLimitOrder={setPendingLimitOrder}
    setPendingFuturesLimitOrder={
  marketMode === "COINBASE_FUTURES"
    ? setPendingCoinbaseFuturesLimitOrder
    : setPendingFuturesLimitOrder
}
    setMessage={setMessage}
  />
)}

</PortfolioPanel>
</div>

<div ref={infoPanelRef}>
  <InfoPanel
    content={infoPanelContent}
    onClose={closeInfoPanel}
  />
</div>

{showResetModal && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
    <div className="w-full max-w-md rounded-3xl border border-red-500/30 bg-[#0f172a] p-8 shadow-[0_20px_80px_rgba(0,0,0,0.6)]">
      <h3 className="text-2xl font-black text-red-400">
        Reset Practice Account
      </h3>

      <p className="mt-4 text-zinc-300 leading-7">
        This will permanently delete your balance, open positions,
        trade history, futures history, and trading statistics.
      </p>

      <p className="mt-3 font-bold text-red-400">
        This action cannot be undone.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <button
          onClick={() => setShowResetModal(false)}
          className="rounded-xl border border-zinc-700 py-3 font-bold text-zinc-300 transition-all hover:border-cyan-500 hover:text-cyan-400"
        >
          Cancel
        </button>

        <button
          onClick={() => {
            resetAccount();
            setShowResetModal(false);
          }}
          className="rounded-xl bg-red-500 py-3 font-black text-white transition-all hover:bg-red-400"
        >
          Yes, Reset
        </button>
      </div>
    </div>
  </div>
)}

<SimulatorTour
  tourStep={tourStep}
  setTourStep={setTourStep}
/>

      </main>

    </>
  );
}