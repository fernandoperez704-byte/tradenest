"use client";

import type { InfoPanelContent } from "@/app/simulator/components/InfoPanel";

import { useEffect, useState, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import { validateGabyThemeCommand } from "@/lib/gaby/core/gabyThemeCommand";
import { useGabyActionFeedback } from "@/lib/gaby/core/useGabyActionFeedback";
import {
  normalizeGabyActionFeedback,
  getGabyRequestedAction,
  type GabyActionFeedback,
} from "@/lib/gaby/core/gabyActionFeedback";
import {
  ArrowUp,
  ClipboardCheck,
  ChartNoAxesCombined,
  TrendingDown,
  TrendingUp,
  ChartCandlestick,
  LayoutDashboard,
  Mic,
  RotateCcw,
  X,
} from "lucide-react";
import { useGabyVoice } from "@/app/simulator/voice/gabyVoice";
import { getRejectionEducation } from "@/lib/gabyMarketIntelligence";
import { saveGabyConversation } from "@/lib/gaby/memory/conversationStorage";

import { latestTradeNestXUpdate } from "@/lib/gaby/core/tradenestxUpdates";
import { useClerk, useUser } from "@clerk/nextjs";

type GabyManualDrawingContext = {
  selectedDrawingTools: string[];
  manualHorizontalLines: Array<{ price: number }>;
  manualTrendLines: Array<{
    id: string;
    start: { time: any; price: number };
    end: { time: any; price: number };
  }>;
  manualFibonacciDrawings: Array<{
    id: string;
    start: { time: any; price: number };
    end: { time: any; price: number };
    levels: Array<{ ratio: number; price: number }>;
  }>;
  manualPriceRangeMeasurements: Array<{
    id: string;
    start: { time: any; price: number };
    end: { time: any; price: number };
    priceChange: number;
    percentageChange: number;
    direction: "UP" | "DOWN" | "FLAT";
  }>;
};

type GabySimulatorCoachProps = {
  userId: string;
  isPaid: boolean;
  onClose?: () => void;
  onConversationEnd?: () => void;

  experimentMessages: {
    role: "user" | "assistant";
    content: string;
  }[];
  setExperimentMessages: (
    messages: {
      role: "user" | "assistant";
      content: string;
    }[]
  ) => void;

  traderDevelopmentEngines?: {
    trendBias: any;
    riskAllocation: any;
    entryQuality: any;
    exitManagement: any;
  };

normalizedTradeReviews: any[];

  mode: string;
  selectedCoin: string;
trades: any[];
futuresHistory: any[];
stockHistory: any[];
setFuturesHistory: any;
  setTrades: any;
positions: any;
spotPositionFacts: any;
futuresPositions: any[];
futuresPositionManagement: any;
experimentFuturesHistory: any[];
experimentPortfolioContext: {
  valuationAccountSnapshot?: unknown;
  positions: any;
  spotPositionFacts: any;
  globalFuturesMarketFacts?: Record<string, unknown> | null;
  globalFuturesPendingOrders?: unknown[];
  globalFuturesRecentHistory?: unknown[];
  spotOrderDraft?: {
    side: "BUY" | "SELL";
    orderType: "MARKET" | "LIMIT";
    amount: number | "";
    limitPrice: number | "";
    sellAll: boolean;
    takeProfit: number | "";
    stopLoss: number | "";
  } | null;
  futuresPositions: any[];
  futuresPositionManagement: any;
  stockPositions: Record<string, number>;
  stockAveragePrices: Record<string, number>;
  stockPrices: Partial<Record<string, number>>;
};
  balance: number;
  marginUsed: number;
  marketIntelligence?: any;
  marketAnalysisSummary?: string;
  movingAverageAnalysis?: any;
  currentEntryQuality?: string | null;
  selectedTimeframe?: string;
  indicatorPanel?: "VOLUME" | "RSI";
  activeEngines?: string[];
  currentPrice?: number;
  stockExecutionContext?: Record<string, unknown> | null;
  stockDayStats?: {
    previousClose: number | null;
    dayHigh: number | null;
    dayLow: number | null;
    dayBarTime: string | null;
    previousDayBarTime: string | null;
  } | null;

  priceChange24h?: number | null;
  priceHigh24h?: number | null;
  priceLow24h?: number | null;
  history?: any[];
  priceLocation?: string | null;
  detectedTrendline?: any;
  getManualDrawingContext: () => GabyManualDrawingContext;
  onAnalysisComplete?: (
  subject: string | null
) => void;


chartNavigationContext?: {
  chartReady: boolean;
  returnChart: {
    marketMode: string;
    symbol: string;
    timeframe: string;
  } | null;
};

simulatorTheme?: "classic" | "black";
onSetSimulatorTheme?: (theme: "classic" | "black") => void;
onChartCommand?: (command: any) => void;
onInfoPanelCommand?: (command: any) => void;
infoPanelContent?: InfoPanelContent | null;
closedInfoPanelTitle?: string | null;
onReopenInfoPanel?: () => void;
getPanelRenderState?: () => {
  type: string;
  title: string;
} | null;

chartHighlightState?: {
  visible: boolean;
  pinned: boolean;
  type?: "SUPPORT" | "RESISTANCE" | "TRENDLINE" | null;
  price?: number | null;

  pinnedHighlights?: Array<{
    id: string;
    type: "SUPPORT" | "RESISTANCE";
    low: number;
    high: number;
  }>;
};

};

export default function GabySimulatorCoach({
  userId,
  isPaid,
  onClose,
  onConversationEnd,
  experimentMessages,
  setExperimentMessages,
traderDevelopmentEngines,
normalizedTradeReviews,
  mode,
  selectedCoin,
trades,
futuresHistory,
stockHistory,
setFuturesHistory,
  setTrades,
  positions,
  spotPositionFacts,
  futuresPositions,
  futuresPositionManagement,
  experimentFuturesHistory,
  experimentPortfolioContext,
  balance,
  marginUsed,
  marketIntelligence,
  marketAnalysisSummary,
  movingAverageAnalysis,
  currentEntryQuality,
  selectedTimeframe,
  indicatorPanel,
  activeEngines,
  currentPrice,
  stockExecutionContext,
  stockDayStats,
  priceChange24h,
  priceHigh24h,
  priceLow24h,
  history,
  priceLocation,
detectedTrendline,
getManualDrawingContext,
onAnalysisComplete,
simulatorTheme,
onSetSimulatorTheme,
onChartCommand,
onInfoPanelCommand,
infoPanelContent,
closedInfoPanelTitle,
onReopenInfoPanel,
getPanelRenderState,
chartHighlightState,
chartNavigationContext,
}: GabySimulatorCoachProps) {
  const { user } = useUser();
  const { openSignIn } = useClerk();

function requireSignIn() {
  if (user) {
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

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(`Not sure what to ask? Ask me about:

Review my last trade
My trades report
My biggest strength
My biggest weakness
My entry quality
My exit timing
My risk management
My trade management
My profit protection
My trading psychology
Leverage & liquidation
Stop losses
How the simulator works   `);
const [loading, setLoading] = useState(false);
const gabyPanelRef = useRef<HTMLDivElement>(null);
const gabyComposerRef = useRef<HTMLDivElement>(null);
const gabyInputRef = useRef<HTMLInputElement>(null);

useEffect(() => {
  const panel = gabyPanelRef.current;
  const composer = gabyComposerRef.current;
  const input = gabyInputRef.current;

  if (!panel || !composer || !input) return;

  const viewport = window.visualViewport;
  const originalMargin = panel.style.marginBottom;

  let frame = 0;
  let blurTimer = 0;
  let lastAdjustmentAt = 0;
  let timers: number[] = [];

  function isMobile() {
    return (
      window.innerWidth < 1280 &&
      window.matchMedia("(pointer: coarse)").matches
    );
  }

  function clearChecks() {
    cancelAnimationFrame(frame);
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  }

  function resetSpace() {
    if (panel) {
      panel.style.marginBottom = originalMargin;
    }
  }

  function ensureComposerVisible() {
    if (!panel || !composer || !input) return;

    if (
      !isMobile() ||
      document.activeElement !== input
    ) {
      return;
    }

    if (
      viewport &&
      Math.abs(viewport.scale - 1) > 0.05
    ) {
      resetSpace();
      return;
    }

    const visibleHeight =
      viewport?.height ?? window.innerHeight;

    const visibleTop = viewport?.offsetTop ?? 0;

    const keyboardOverlap = Math.max(
      0,
      window.innerHeight - visibleHeight
    );

    panel.style.marginBottom =
      keyboardOverlap > 80
        ? `${Math.ceil(keyboardOverlap + 16)}px`
        : originalMargin;

    const visibleBottom =
      visibleTop + visibleHeight - 12;

    const composerBottom =
      composer.getBoundingClientRect().bottom;

    if (composerBottom > visibleBottom) {
      window.scrollBy({
        top: Math.ceil(composerBottom - visibleBottom),
        behavior: "instant",
      });
    }
  }

  function scheduleCorrection() {
    cancelAnimationFrame(frame);

    frame = requestAnimationFrame(
      ensureComposerVisible
    );
  }

  function handleFocus() {
    if (!isMobile()) return;

    window.clearTimeout(blurTimer);
    clearChecks();

    lastAdjustmentAt = Date.now();

    scheduleCorrection();

    for (const delay of [80, 180, 350, 600, 1000]) {
      timers.push(
        window.setTimeout(scheduleCorrection, delay)
      );
    }
  }

  function handleResize() {
    if (document.activeElement !== input) return;

    lastAdjustmentAt = Date.now();
    scheduleCorrection();
  }

  function handleViewportScroll() {
    if (
      document.activeElement === input &&
      Date.now() - lastAdjustmentAt < 1200
    ) {
      scheduleCorrection();
    }
  }

  function handleBlur() {
    clearChecks();

    blurTimer = window.setTimeout(
      resetSpace,
      180
    );
  }

  input.addEventListener("focus", handleFocus);
  input.addEventListener("pointerdown", handleFocus);
  input.addEventListener("blur", handleBlur);

  viewport?.addEventListener("resize", handleResize);
  viewport?.addEventListener("scroll", handleViewportScroll);

  window.addEventListener("resize", handleResize);

  return () => {
    clearChecks();
    window.clearTimeout(blurTimer);

    input.removeEventListener("focus", handleFocus);
    input.removeEventListener("pointerdown", handleFocus);
    input.removeEventListener("blur", handleBlur);

    viewport?.removeEventListener("resize", handleResize);
    viewport?.removeEventListener("scroll", handleViewportScroll);

    window.removeEventListener("resize", handleResize);

    resetSpace();
  };
}, []);

const isMountedRef = useRef(false);

const [panelPresentation, setPanelPresentation] = useState<{
  title: string;
  type: string;
  originalAnswer: string;
  notices: string;
} | null>(null);

const [deferredChartAnalysis, setDeferredChartAnalysis] = useState<{
  command: {
    action: "SHOW";
    content: InfoPanelContent;
  };
  originalAnswer: string;
  notices: string;
} | null>(null);

const activeChartAnalysis =
  deferredChartAnalysis?.originalAnswer === answer
    ? deferredChartAnalysis
    : null;

const chartAnalysisSummary =
  activeChartAnalysis?.command.content.description?.trim() ?? "";

function confirmPanelExecution(command: any) {
  if (
    !getPanelRenderState ||
    !["SHOW", "CLOSE"].includes(command?.action)
  ) {
    return;
  }

  const action = command.action;
  const content = command.content ?? command;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const rendered = getPanelRenderState();

      const committed =
        action === "CLOSE"
          ? rendered === null
          : rendered !== null &&
            rendered.type === content.type &&
            (
              !content.title ||
              rendered.title === content.title
            );

      appendFeedback({
        capability: "INFO_PANEL",
        action,
        status: committed ? "COMMITTED" : "NOT_APPLIED",
      });
    });
  });
}

const baseDisplayedAnswer =
  panelPresentation !== null &&
  answer === panelPresentation.originalAnswer &&
  infoPanelContent?.type === panelPresentation.type &&
  infoPanelContent?.title === panelPresentation.title
    ? [
        `Info Panel: ${panelPresentation.title}`,
        panelPresentation.notices,
      ].filter(Boolean).join("\n\n")
    : activeChartAnalysis
      ? [
          chartAnalysisSummary.length > 0 &&
          chartAnalysisSummary.length <= 420
            ? chartAnalysisSummary
            : `Chart analysis: ${activeChartAnalysis.command.content.title}`,
          activeChartAnalysis.notices,
        ].filter(Boolean).join("\n\n")
      : answer;

const displayedAnswer =
  closedInfoPanelTitle && !infoPanelContent
    ? [
        baseDisplayedAnswer,
        "The " + closedInfoPanelTitle + " panel is now closed.",
      ].filter(Boolean).join("\n\n")
    : baseDisplayedAnswer;

const { getPreviousFeedback, rememberFeedback, appendFeedback } =
  useGabyActionFeedback(user?.id, "SIMULATOR");

const requestPendingRef = useRef(false);

const activeChartRef = useRef({
  mode,
  selectedCoin,
  selectedTimeframe,
});

useEffect(() => {
  activeChartRef.current = {
    mode,
    selectedCoin,
    selectedTimeframe,
  };
}, [mode, selectedCoin, selectedTimeframe]);

useEffect(() => {
  isMountedRef.current = true;

  return () => {
    isMountedRef.current = false;
  };
}, []);

const [upgradeRequired, setUpgradeRequired] = useState(false);


const updateAnnouncementHandledRef = useRef(false);
const experienceSelectedThisSessionRef = useRef(false);


type GabyLongTermMemory = {
  goals: string[];
  strategies: string[];
  recurringIssues: string[];
  learnedConcepts: string[];
  preferences: string[];
  importantContext: string[];
};



const [longTermMemory, setLongTermMemory] = useState<GabyLongTermMemory>({
  goals: [],
  strategies: [],
  recurringIssues: [],
  learnedConcepts: [],
  preferences: [],
  importantContext: [],
});

const [gabyMemoryLoaded, setGabyMemoryLoaded] = useState(false);
const [showExperienceOnboarding, setShowExperienceOnboarding] = useState(false);

const latestTradeNestXUpdateId =
  latestTradeNestXUpdate.id;

const hasSeenLatestTradeNestXUpdate =
  longTermMemory.importantContext.includes(
    `Seen TradeNestX update: ${latestTradeNestXUpdateId}`
  );

const hasTradingExperienceMemory =
  longTermMemory.importantContext.some((item) =>
    item.startsWith("Trading experience:")
  );

useEffect(() => {
  if (!user?.id || !isPaid) {
    setGabyMemoryLoaded(false);
    return;
  }

  (async () => {
    try {
      const response = await fetch("/api/gaby-memory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "GET_MEMORY",
          expectedUserId: user.id,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to load Gaby memory");
      }

      const { memory } = await response.json();

      if (!isMountedRef.current) return;

      if (memory) {

        if (memory.longTermMemory) {
  setLongTermMemory({
    goals: Array.isArray(memory.longTermMemory.goals)
      ? memory.longTermMemory.goals
      : [],
    strategies: Array.isArray(memory.longTermMemory.strategies)
      ? memory.longTermMemory.strategies
      : [],
    recurringIssues: Array.isArray(memory.longTermMemory.recurringIssues)
      ? memory.longTermMemory.recurringIssues
      : [],
    learnedConcepts: Array.isArray(memory.longTermMemory.learnedConcepts)
      ? memory.longTermMemory.learnedConcepts
      : [],
    preferences: Array.isArray(memory.longTermMemory.preferences)
      ? memory.longTermMemory.preferences
      : [],
    importantContext: Array.isArray(memory.longTermMemory.importantContext)
      ? memory.longTermMemory.importantContext
      : [],
  });
}

      }
      setGabyMemoryLoaded(true);
    } catch (error) {
      console.error("Failed to load Gaby memory:", error);
      setGabyMemoryLoaded(false);
    }
  })();
}, [user?.id, isPaid]);

useEffect(() => {
  if (!user?.id || !isPaid || !gabyMemoryLoaded) return;

  if (hasTradingExperienceMemory) {
    setShowExperienceOnboarding(false);
    return;
  }

  setShowExperienceOnboarding(true);
}, [user?.id, isPaid, gabyMemoryLoaded, hasTradingExperienceMemory]);

function buildPersonalizedReviewFacts() {
  return (normalizedTradeReviews ?? []).slice(0, 50).map((review: any) => ({
    result: review?.result ?? null,
    side: review?.side ?? null,
    trendAligned: review?.trendAligned ?? null,
    marketDirection: review?.marketAtEntry?.marketDirection ?? null,
    marketStructure: review?.marketAtEntry?.marketStructure ?? null,
    priceLocation: review?.priceLocation ?? null,
    entryQuality: review?.entryQuality ?? null,
    entryReviewQuality: review?.entry?.quality ?? null,
    entryStrengths: review?.entry?.strengths ?? [],
    entryWeaknesses: review?.entry?.weaknesses ?? [],
    entryLesson: review?.entry?.lesson ?? null,
    riskLevel: review?.riskLevel ?? null,
    riskRating: review?.riskReview?.rating ?? null,
    riskExplanation: review?.riskReview?.explanation ?? null,
    managementQuality: review?.management?.managementQuality ?? null,
    managementLesson: review?.management?.lesson ?? null,
    exitQuality: review?.exit?.exitQuality ?? null,
    exitLesson: review?.exit?.lesson ?? null,
    primaryWeakness: review?.primaryWeakness ?? null,
    mainLesson: review?.mainLesson ?? null,
  }));
}

function buildTraderReportFacts() {
  const getDate = (t: any) => {
    const raw = t?.createdAt ?? t?.closedAt ?? t?.time ?? null;
    if (!raw) return null;
    if (typeof raw?.toDate === "function") return raw.toDate();
    if (typeof raw?.seconds === "number") return new Date(raw.seconds * 1000);
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const reviews = normalizedTradeReviews ?? [];
  const result = (t: any) => String(t?.result ?? t?.outcome ?? "").toUpperCase();
  const wins = reviews.filter((t: any) => ["PROFIT", "WIN"].includes(result(t))).length;
  const losses = reviews.filter((t: any) => result(t) === "LOSS").length;
  const cumulativePnl = reviews.reduce((sum: number, t: any) => sum + (Number(t?.pnl) || 0), 0);

  const months = Object.values(reviews.reduce((acc: Record<string, any>, t: any) => {
    const date = getDate(t);
    if (!date) return acc;
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    acc[key] ??= { label: date.toLocaleDateString("en-US", { month: "short", year: "numeric" }), trades: 0, wins: 0, pnl: 0 };
    acc[key].trades++;
    if (["PROFIT", "WIN"].includes(result(t))) acc[key].wins++;
    acc[key].pnl += Number(t?.pnl) || 0;
    return acc;
  }, {})) as any[];

  const days = Object.values(reviews.reduce((acc: Record<string, any>, t: any) => {
    const date = getDate(t);
    if (!date) return acc;
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    acc[key] ??= { label: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), trades: 0, pnl: 0 };
    acc[key].trades++;
    acc[key].pnl += Number(t?.pnl) || 0;
    return acc;
  }, {})) as any[];

  return {
    totalTrades: reviews.length,
    wins,
    losses,
    winRate: reviews.length ? (wins / reviews.length) * 100 : 0,
    cumulativePnl,
    bestMonth: months.length ? months.reduce((a, b) => b.pnl > a.pnl ? b : a) : null,
    worstMonth: months.length ? months.reduce((a, b) => b.pnl < a.pnl ? b : a) : null,
    bestDay: days.length ? days.reduce((a, b) => b.pnl > a.pnl ? b : a) : null,
    worstDay: days.length ? days.reduce((a, b) => b.pnl < a.pnl ? b : a) : null,
  };
}

const containsTemporaryMarketData = useCallback((value: string) => {
  const text = value.toLowerCase();

  const temporaryMarketTerms = [
    "current price",
    "current support",
    "current resistance",
    "nearest support",
    "nearest resistance",
    "next support",
    "next resistance",
    "current rsi",
    "current momentum",
    "current volume",
    "current market direction",
    "current market structure",
    "current pattern",
    "current position",
    "take profit",
    "stop loss price",
    "chart highlight",
  ];

  return temporaryMarketTerms.some((term) => text.includes(term));
}, []);

const addLongTermMemory = useCallback(
  async (category: keyof GabyLongTermMemory, value: string) => {
    if (!isMountedRef.current) return;
    if (!user?.id || !isPaid || !gabyMemoryLoaded) return;

    const cleanValue = value.trim();

    if (!cleanValue) return;
    if (containsTemporaryMarketData(cleanValue)) return;

    try {
      const response = await fetch("/api/gaby-memory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "APPLY_MEMORY_ACTION",
          expectedUserId: user.id,
          category,
          value: cleanValue,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to add Gaby memory");
      }

      const data = await response.json();

      if (!isMountedRef.current) return;

      if (data.longTermMemory) {
        setLongTermMemory(data.longTermMemory);
      }
    } catch (error) {
      console.error("Failed to add Gaby memory:", error);
    }
  },
  [
    user?.id,
    isPaid,
    gabyMemoryLoaded,
    containsTemporaryMarketData,
  ]
);



function selectTradingExperience(
  level: "NEW" | "SOME" | "EXPERIENCED"
) {
  experienceSelectedThisSessionRef.current = true;

  addLongTermMemory(
    "importantContext",
    `Trading experience: ${level}`
  );

  setShowExperienceOnboarding(false);

  const firstName = user?.firstName?.trim();
  const name = firstName ? `, ${firstName}` : "";

  const messages = {
    NEW: `Perfect${name}. I'll help you learn trading step by step. When important concepts show up, I'll explain what they mean and use visuals when they can make things easier to understand.`,
    SOME: `Got it${name}. I'll build on what you already know, explain concepts when they're relevant, and use visuals when they can help you understand the market more clearly.`,
    EXPERIENCED: `Got it${name}. I'll keep the coaching focused and avoid covering basic concepts unless they're relevant to what you're analyzing or doing.`,
  };

  setAnswer(messages[level]);
}

  async function requestGabyResponse(customQuestion: string) {
    if (

      !user?.id ||
      !isMountedRef.current ||
      requestPendingRef.current
    ) {
      return;
    }

    const text = customQuestion.trim();

    if (!text) return;

    if (
      !selectedCoin ||
      !selectedTimeframe ||
      typeof currentPrice !== "number" ||
      !Number.isFinite(currentPrice) ||
      currentPrice <= 0
    ) {
      setAnswer("Market information is not ready yet.");
      return;
    }

    const messages = [
      ...experimentMessages.slice(-28),
      {
        role: "user" as const,
        content: text,
      },
    ];

    requestPendingRef.current = true;
    setLoading(true);
    setUpgradeRequired(false);

    try {
      const response = await fetch("/api/gaby-simulator", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          expectedUserId: user.id,
          memoryProcessingEnabled: isPaid && gabyMemoryLoaded,
          simulatorLayout:
            window.matchMedia("(min-width: 1280px)").matches
              ? "DESKTOP"
              : "MOBILE",
          simulatorTheme:
            window.matchMedia("(min-width: 1280px)").matches
              ? simulatorTheme ?? null
              : "black",
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          previousActionFeedback: getPreviousFeedback(
            experimentMessages.length > 0
          ),

          infoPanelContext:
            infoPanelContent &&
            (
              !getPanelRenderState ||
              getPanelRenderState()?.type === infoPanelContent.type
            )
            ? {
                open: true,
                type: infoPanelContent.type,
                title: infoPanelContent.title,
                subtitle: infoPanelContent.subtitle ?? null,
                description: infoPanelContent.description ?? null,
                sections: infoPanelContent.sections ?? [],
              }
            : {
                open: false,
              },

          marketContext: {
            chartNavigationContext,
            marketMode: mode,
            globalFuturesMarketFacts:
              mode === "GLOBAL_FUTURES"
                ? experimentPortfolioContext.globalFuturesMarketFacts
                : undefined,
            selectedCoin,
            selectedTimeframe,
            indicatorPanel,
            activeEngines,
            currentPrice,
            stockExecutionContext:
              mode === "STOCKS"
                ? stockExecutionContext ?? null
                : undefined,
            stockDayStats:
              mode === "STOCKS" ? stockDayStats ?? null : undefined,
            priceChange24h,
            priceHigh24h,
            priceLow24h,
            priceLocation,
            detectedTrendline,
            marketDirection: movingAverageAnalysis?.direction,
            structure: marketIntelligence?.structure,
            ma7: movingAverageAnalysis?.ma7,
            ma25: movingAverageAnalysis?.ma25,
            ma99: movingAverageAnalysis?.ma99,
            nearestSupport: marketIntelligence?.nearestSupport,
            nextSupport: marketIntelligence?.nextSupport,
            nearestResistance: marketIntelligence?.nearestResistance,
            nextResistance: marketIntelligence?.nextResistance,
            supportLevels: marketIntelligence?.supportLevels,
            resistanceLevels: marketIntelligence?.resistanceLevels,
            rsiAnalysis: marketIntelligence?.rsiAnalysis,
            momentumAnalysis: marketIntelligence?.momentumAnalysis,
            volumeAnalysis: marketIntelligence?.volumeAnalysis,
            marketAnalysisSummary,
            history: history?.slice(-200) ?? [],
            rejectionEducation:
              selectedTimeframe && history?.length
                ? getRejectionEducation(history, selectedTimeframe)
                : null,
            marketState: marketIntelligence?.marketState,
            controlStrength: marketIntelligence?.controlStrength,
            moveCondition: marketIntelligence?.moveCondition,
            maStructureExtension: marketIntelligence?.maStructureExtension,
            fallForce: marketIntelligence?.fallForce,
            bouncePressure: marketIntelligence?.bouncePressure,
            momentumStage: marketIntelligence?.momentumStage,
            marketConviction: marketIntelligence?.marketConviction,
            patternAnalysis: marketIntelligence?.patternAnalysis,

            ...getManualDrawingContext(),

            chartHighlightState: chartHighlightState ?? {
              visible: false,
              pinned: false,
              type: null,
              price: null,
            },
          },

          positionContext: {
            ...experimentPortfolioContext,
            globalFuturesMarketFacts: undefined,
            balance,
            marginUsed,
          },

          traderDevelopmentContext: {
            traderDevelopmentEngines,
            traderReportFacts: buildTraderReportFacts(),
            personalizedReviewFacts: buildPersonalizedReviewFacts(),
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gaby request failed.");
      }

      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error("Gaby returned an empty response.");
      }

      if (!isMountedRef.current) return;

      if (data.upgradeRequired === true) {
        setAnswer(data.answer);
        setUpgradeRequired(true);
        return;
      }

      const actionFeedback = normalizeGabyActionFeedback(
        data.actionFeedback
      );

      const recordInterfaceFeedback = (
        capability: "CHART" | "INFO_PANEL",
        command: unknown,
        status: "DISPATCHED" | "SKIPPED" | "DEFERRED",
        reason?: GabyActionFeedback["reason"]
      ) => {
        const action = getGabyRequestedAction(command);

        if (!action) return;

        actionFeedback.push({
          capability,
          action,
          status,
          ...(reason ? { reason } : {}),
        });
      };

      let gabyAnswer = data.answer;

      const themeCommand = validateGabyThemeCommand(data.themeCommand);

      if (themeCommand) {
        let status: GabyActionFeedback["status"] = "NOT_APPLIED";

        try {
          if (
            window.matchMedia("(min-width: 1280px)").matches &&
            onSetSimulatorTheme
          ) {
            flushSync(() => {
              onSetSimulatorTheme(themeCommand.theme);
            });

            const appliedTheme = document
              .querySelector("[data-simulator-theme]")
              ?.getAttribute("data-simulator-theme");

            if (appliedTheme === themeCommand.theme) {
              status = "COMMITTED";
            }
          } else {
            status = "UNAVAILABLE";
          }
        } catch {
          status = "FAILED";
        }

        actionFeedback.push({
          capability: "THEME",
          action: "SET",
          status,
        });

        if (status === "COMMITTED") {
          const label =
            themeCommand.theme === "black"
              ? "Pure Black"
              : "Classic Dark";

          gabyAnswer += "\n\n" + label + " is now active.";
        } else {
          gabyAnswer += "\n\nThe theme change was not applied.";
        }
      } else if (
        actionFeedback.some(
          (feedback) =>
            feedback.capability === "THEME" &&
            (feedback.status === "REJECTED" ||
              feedback.status === "UNAVAILABLE")
        )
      ) {
        gabyAnswer += "\n\nThe requested theme change was not applied.";
      }

      if (
        actionFeedback.some(
          (feedback) =>
            feedback.capability === "INFO_PANEL" &&
            feedback.action === "SHOW" &&
            feedback.status === "REJECTED"
        )
      ) {
        gabyAnswer +=
          "\n\nThe requested Info Panel could not be opened.";
      }

      if (data.memoryProcessed === true) {
        if (data.longTermMemory) {
          setLongTermMemory(data.longTermMemory);
        }

        const memoryAction = data.memoryAction;

        if (memoryAction?.explicitRequest === true) {
          if (memoryAction.action === "ADD") {
            gabyAnswer += "\n\nI'll remember that.";
          } else if (memoryAction.action === "UPDATE") {
            gabyAnswer += "\n\nI've updated what I remember.";
          } else if (memoryAction.action === "REMOVE") {
            gabyAnswer += "\n\nI've removed that from my memory.";
          }
        }
      }

      const activeChart = activeChartRef.current;
      let chartCommandDispatched = false;

      if (
        data.chartCommand &&
        data.chartCommand.action !== "NONE"
      ) {
        if (
          activeChart.mode === mode &&
          activeChart.selectedCoin === selectedCoin &&
          activeChart.selectedTimeframe === selectedTimeframe
        ) {
          if (onChartCommand) {
            onChartCommand(data.chartCommand);
            chartCommandDispatched = true;

            recordInterfaceFeedback(
              "CHART", data.chartCommand, "DISPATCHED"
            );
          } else {
            recordInterfaceFeedback(
              "CHART", data.chartCommand, "SKIPPED",
              "HANDLER_UNAVAILABLE"
            );
          }
        } else {
          recordInterfaceFeedback(
            "CHART", data.chartCommand, "SKIPPED",
            "CHART_CHANGED"
          );

          gabyAnswer +=
            "\n\nThe chart changed while I was responding, so I didn't apply the chart annotation.";
        }
      }

      const incomingPanelCommand = data.panelCommand;

      const deferredChartPanel =
        chartCommandDispatched &&
        incomingPanelCommand?.action === "SHOW" &&
        (
          incomingPanelCommand.content?.type === "MARKET_INFO" ||
          incomingPanelCommand.content?.type === "NEWS"
        )
          ? incomingPanelCommand
          : null;

      if (deferredChartPanel) {
        recordInterfaceFeedback(
          "INFO_PANEL", deferredChartPanel, "DEFERRED",
          "WAITING_FOR_USER"
        );
      }

      const previousEducationalPanel =
        infoPanelContent?.type === "MARKET_INFO" ||
        infoPanelContent?.type === "NEWS";

      const panelCommand =
        deferredChartPanel
          ? previousEducationalPanel
            ? { action: "CLOSE" }
            : null
          : chartCommandDispatched &&
              previousEducationalPanel &&
              (
                !incomingPanelCommand ||
                incomingPanelCommand.action === "KEEP" ||
                incomingPanelCommand.action === "NONE"
              )
            ? { action: "CLOSE" }
            : incomingPanelCommand;

      const dispatchPanel = (command: unknown) => {
        if (!onInfoPanelCommand) {
          recordInterfaceFeedback(
            "INFO_PANEL", command, "SKIPPED",
            "HANDLER_UNAVAILABLE"
          );
          return;
        }

        onInfoPanelCommand(command);

        recordInterfaceFeedback(
          "INFO_PANEL", command, "DISPATCHED"
        );

        confirmPanelExecution(command);
      };

      if (panelCommand?.action === "SHOW") {
        if (panelCommand.type === "TRADER_REPORT") {
          dispatchPanel({
            ...panelCommand,
            subtitle: "Spot • Futures • Stocks",
            description:
              "Verified performance data from your TradeNestX simulator history and Trader Development engines.",
            data: {
              engines: traderDevelopmentEngines,
              reviews: normalizedTradeReviews,
              trades,
              futuresHistory: experimentFuturesHistory,
              stockHistory,
            },
          });
        } else if (panelCommand.type === "TRADE_REVIEW") {
          const snapshotId = panelCommand.snapshotId;

          const trade = snapshotId
            ? [
                ...trades,
                ...experimentFuturesHistory,
                ...stockHistory,
              ].find((item) =>
                [
                  item.snapshotId,
                  item.review?.snapshotId,
                  item.automaticReview?.snapshotId,
                ].includes(snapshotId)
              )
            : null;

          const review =
            trade?.review ?? trade?.automaticReview;

          if (trade && review) {
            dispatchPanel({
              action: "SHOW",
              type: "TRADE_REVIEW",
              title: `Trade Review — ${trade.coin || trade.symbol}`,
              description:
                "Verified review facts from the TradeNestX Trade Review Engine.",
              data: {
                review,
                trade,
              },
            });
          } else if (
            typeof snapshotId === "string" &&
            panelCommand.data?.review?.snapshotId === snapshotId &&
            panelCommand.data?.review?.engine &&
            typeof panelCommand.data.review.engine === "object" &&
            !Array.isArray(panelCommand.data.review.engine)
          ) {
            dispatchPanel({
              action: "SHOW",
              type: "TRADE_REVIEW",
              title: panelCommand.title || "Trade Review",
              description: panelCommand.data.trade
                ? "Saved review from the TradeNestX Trade Review Engine."
                : "Saved review from the TradeNestX Trade Review Engine. The original trade chart is not available in the loaded history.",
              data: {
                review: panelCommand.data.review,
                trade: panelCommand.data.trade ?? null,
              },
            });
          } else {
            recordInterfaceFeedback(
              "INFO_PANEL", panelCommand, "SKIPPED",
              "REVIEW_UNAVAILABLE"
            );

            gabyAnswer +=
              "\n\nThe corresponding trade review panel is not available in the loaded simulator history.";
          }
        } else {
          dispatchPanel(panelCommand);
        }
      } else if (panelCommand?.action === "CLOSE") {
        dispatchPanel(panelCommand);
      }

      rememberFeedback(actionFeedback);

      setExperimentMessages([
        ...messages,
        {
          role: "assistant",
          content: gabyAnswer,
        },
      ]);

      if (isPaid && user?.id) {
        void saveGabyConversation({
          userId: user.id,
          question: text,
          answer: gabyAnswer,
          topic: null,
        }).catch((error) => {
          console.error("Failed to save Gaby V2 conversation:", error);
        });
      }

      setDeferredChartAnalysis(
        deferredChartPanel
          ? {
              command: deferredChartPanel,
              originalAnswer: gabyAnswer,
              notices: gabyAnswer.slice(data.answer.length).trim(),
            }
          : null
      );

      const educationalPanel =
        panelCommand?.action === "SHOW" &&
        (
          panelCommand.content?.type === "MARKET_INFO" ||
          panelCommand.content?.type === "NEWS"
        ) &&
        typeof panelCommand.content?.title === "string" &&
        onInfoPanelCommand
          ? panelCommand.content
          : null;

      setPanelPresentation(
        educationalPanel
          ? {
              title: educationalPanel.title,
              type: educationalPanel.type,
              originalAnswer: gabyAnswer,
              notices: gabyAnswer.slice(data.answer.length).trim(),
            }
          : null
      );

      setAnswer(gabyAnswer);
      setQuestion("");

      return gabyAnswer;
    } catch (error) {
      if (!isMountedRef.current) return;

      setAnswer(
        error instanceof Error
          ? error.message
          : "Gaby could not respond right now."
      );
    } finally {
      requestPendingRef.current = false;

      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }

  async function askGaby(customQuestion?: string) {
    if (!isMountedRef.current || !requireSignIn()) return;
    return await requestGabyResponse(customQuestion ?? question);
  }

useEffect(() => {
  if (!user?.id || !isPaid || !gabyMemoryLoaded) return;
  if (!hasTradingExperienceMemory) return;
  if (hasSeenLatestTradeNestXUpdate) return;
  if (experienceSelectedThisSessionRef.current) return;
  if (updateAnnouncementHandledRef.current) return;

  updateAnnouncementHandledRef.current = true;

  setAnswer(latestTradeNestXUpdate.announcement);

  addLongTermMemory(
    "importantContext",
    `Seen TradeNestX update: ${latestTradeNestXUpdateId}`
  );

}, [
  user?.id,
  isPaid,
  gabyMemoryLoaded,
  hasTradingExperienceMemory,
  hasSeenLatestTradeNestXUpdate,
  addLongTermMemory,
]);

const { voiceMode, toggleVoiceMode } = useGabyVoice({
  canStart: requireSignIn,

  onCommand: (command) => {
    setQuestion(command);
    return askGaby(command);
  },

  onWake: () => {
    const firstName = user?.firstName?.trim();

    setAnswer(
      firstName
        ? `Hi ${firstName}! What can I help you with?`
        : "Hi! What can I help you with?"
    );
  },

  onError: (message) => {
    setAnswer(message);
  },
});

return (
  <div ref={gabyPanelRef} className="relative flex min-h-0 flex-col rounded-none border-0 bg-black xl:rounded-2xl xl:border p-3 xl:p-2.5 shadow-[0_16px_48px_rgba(0,0,0,0.35)] xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-panel,#111827)]">
    <div className="flex items-center justify-between border-b border-white/10 pb-2">
      <span className="text-base font-bold tracking-tight text-cyan-300">
        Gaby
      </span>

      <div className="flex items-center gap-1">
        {user?.id && (
          <button
            type="button"
            disabled={loading}
            aria-label="Start a new conversation"
            title="New conversation"
            onClick={() => {
              onConversationEnd?.();
              setExperimentMessages([]);
              setQuestion("");
              setAnswer("Not sure what to ask?");
            }}
            className="flex h-9 w-9 items-center xl:h-8 xl:w-8 justify-center rounded-lg text-zinc-400 transition-none hover:text-cyan-400 active:text-cyan-400 disabled:opacity-50 xl:rounded-md xl:border xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:transition-none xl:hover:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
          >
            <RotateCcw size={17} />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Gaby"
          title="Close"
          className="flex h-9 w-9 items-center xl:h-8 xl:w-8 justify-center rounded-lg text-zinc-400 transition-none hover:text-cyan-400 active:text-cyan-400 xl:rounded-md xl:border xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:transition-none xl:hover:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
        >
          <X size={20} />
        </button>
      </div>
    </div>

    <div className="min-h-0 max-h-[min(460px,50dvh)] overflow-y-auto px-0.5 py-3 xl:max-h-[min(340px,45dvh)] xl:py-2 text-base leading-relaxed text-zinc-200 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {loading ? (
          "Gaby is reviewing..."
        ) : showExperienceOnboarding ? (
          <div>
            <p className="mb-4 font-semibold text-white">
              {user?.firstName
                ? `Hi ${user.firstName}! Before we get started, how much experience do you have with trading?`
                : "Hi! Before we get started, how much experience do you have with trading?"}
            </p>

            <div className="grid gap-2">
              <button
                onClick={() => selectTradingExperience("NEW")}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900/80 px-3 py-2 text-left text-sm font-semibold text-zinc-300 transition-none hover:border-cyan-400 hover:text-cyan-400 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:transition-none xl:hover:text-cyan-400"
              >
                New — I'm just getting started
              </button>

              <button
                onClick={() => selectTradingExperience("SOME")}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900/80 px-3 py-2 text-left text-sm font-semibold text-zinc-300 transition-none hover:border-cyan-400 hover:text-cyan-400 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:transition-none xl:hover:text-cyan-400"
              >
                Some experience — I understand the basics
              </button>

              <button
                onClick={() => selectTradingExperience("EXPERIENCED")}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900/80 px-3 py-2 text-left text-sm font-semibold text-zinc-300 transition-none hover:border-cyan-400 hover:text-cyan-400 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:transition-none xl:hover:text-cyan-400"
              >
                Experienced — I'm comfortable with trading concepts
              </button>
            </div>
          </div>
        ) : answer.startsWith("Not sure what to ask?") ? (
          <>
            <p className="mb-3 text-sm text-zinc-400 xl:mb-2">
              What would you like to explore?
            </p>

            <div className="grid grid-cols-2 gap-2">
{[
  {
    prompt: "Review my last trade",
    label: "Review last trade",
    Icon: ClipboardCheck,
  },
  {
    prompt: "Show my trades report",
    label: "Trading report",
    Icon: ChartNoAxesCombined,
  },
  {
    prompt: "Where is the nearest support?",
    label: "Nearest support",
    Icon: TrendingDown,
  },
  {
    prompt: "Where is the nearest resistance?",
    label: "Nearest resistance",
    Icon: TrendingUp,
  },
  {
    prompt: "What is the overall market direction?",
    label: "Market direction",
    Icon: ChartCandlestick,
  },
  {
    prompt: "Explain Panel",
    label: "Explain panel",
    Icon: LayoutDashboard,
  },
].map(({ prompt, label, Icon }) => (
  <button
    key={prompt}
    type="button"
    title={prompt}
    onClick={() => {
      if (prompt === "Explain Panel") {
        window.dispatchEvent(new Event("startSimulatorTour"));
        return;
      }

      void askGaby(prompt);
    }}
    className={`min-h-[48px] min-w-0 w-full items-center gap-2.5 xl:min-h-[40px] xl:gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2.5 text-left text-xs font-medium xl:px-2.5 xl:py-1.5 text-zinc-200 transition-none hover:border-cyan-400 hover:text-cyan-400 active:border-cyan-400 active:text-cyan-400 sm:text-sm xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:rounded-lg xl:border-zinc-700 xl:transition-none xl:hover:border-cyan-400 xl:hover:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:text-cyan-400 ${
      prompt === "Explain Panel" ? "hidden xl:flex" : "flex"
    }`}
  >
    <Icon size={17} className="shrink-0 text-cyan-400" />
    <span>{label}</span>
  </button>
))}
            </div>
          </>
) : (
  <>
    <div className="whitespace-pre-line">
  {displayedAnswer.split(/(\*\*[\s\S]+?\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    )
  )}
</div>

    {closedInfoPanelTitle && !infoPanelContent && onReopenInfoPanel && (
      <button
        type="button"
        onClick={onReopenInfoPanel}
        className="mt-3 flex h-9 items-center gap-2 rounded-lg border border-cyan-500/30 bg-zinc-900/80 px-3 text-xs font-semibold text-cyan-300 transition-all duration-200 hover:border-cyan-400 hover:shadow-[0_0_10px_rgba(34,211,238,0.18)] active:scale-[0.98] xl:bg-[color:var(--tnx-simulator-control,#111827)]"
      >
        <RotateCcw size={14} />
        Reopen Panel
      </button>
    )}

    {activeChartAnalysis && onInfoPanelCommand && (
      <button
        type="button"
        onClick={() => {
          const { command, originalAnswer, notices } =
            activeChartAnalysis;

          onInfoPanelCommand(command);

          appendFeedback({
            capability: "INFO_PANEL",
            action: "SHOW",
            status: "DISPATCHED",
          });

          confirmPanelExecution(command);

          setPanelPresentation({
            title: command.content.title,
            type: command.content.type,
            originalAnswer,
            notices,
          });

          setDeferredChartAnalysis(null);
        }}
        className="mt-3 rounded-lg border border-cyan-500/40 px-3 py-2 text-sm font-semibold text-cyan-300 hover:border-cyan-400 xl:h-8 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:py-0 xl:text-xs xl:hover:text-cyan-400"
      >
        View detailed analysis
      </button>
    )}

    {upgradeRequired && (
      <button
        onClick={async () => {
          const res = await fetch("/api/stripe/checkout", { method: "POST" });
          const data = await res.json();
          if (data.url) window.location.href = data.url;
        }}
        className="mt-4 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-black text-black"
      >
        Upgrade to TradeNestX Pro
      </button>
    )}
  </>
)}
      </div>


      <div ref={gabyComposerRef} className="flex shrink-0 items-center gap-2 border-t border-white/10 pt-3 xl:pt-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
onKeyDown={(e) => {
  if (e.key !== "Enter") return;

  if (!requireSignIn()) return;

  askGaby();
}}
          ref={gabyInputRef}
          placeholder="Ask Gaby..."
          className="h-11 min-w-0 flex-1 rounded-xl xl:h-9 border border-cyan-400/30 bg-zinc-900/80 px-3 text-base text-white outline-none transition-none placeholder:text-zinc-500 shadow-[0_0_10px_rgba(34,211,238,0.10)] focus:border-cyan-400 max-xl:focus:shadow-[0_0_14px_rgba(34,211,238,0.20)] xl:text-sm xl:rounded-lg xl:border-cyan-400/30 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:shadow-[0_0_10px_rgba(34,211,238,0.10)] xl:transition-none"
        />

<div className="contents">
  <div className="group relative shrink-0">
  <button
    type="button"
    onClick={toggleVoiceMode}
    aria-label={voiceMode ? "Turn voice off" : "Turn voice on"}
    aria-pressed={voiceMode}
    title={voiceMode ? "Turn voice off" : "Turn voice on"}
    className={`flex h-11 w-11 xl:h-9 xl:w-9 items-center justify-center rounded-xl border transition-none xl:rounded-lg xl:transition-none ${
      voiceMode
        ? "border-red-500 bg-red-500/10 text-red-400"
        : "border-zinc-800 bg-zinc-900/80 text-cyan-300 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)]"
    }`}
  >
    <Mic size={19} />
  </button>

<div className="hidden xl:block">
  <div className="pointer-events-none absolute bottom-full right-0 z-50 mb-2 hidden w-64 rounded-lg border border-cyan-400/20 bg-[color:var(--tnx-simulator-raised,#020617)] px-3 py-2 text-xs leading-5 text-zinc-300 shadow-xl group-hover:block">
    <span className="font-bold text-cyan-300">Voice Command:</span>{" "}
    Turn Voice ON, then start your question with{" "}
    <span className="font-bold text-white">“Gaby”</span>.
    <br />
    Example: “Gaby, where is the nearest support?”
  </div>
</div>
</div>


<button
  onClick={() => {
    if (!requireSignIn()) return;
    askGaby();
  }}
  disabled={loading}
  aria-label="Ask Gaby"
  title="Ask Gaby"
  className="flex h-11 w-11 xl:h-9 xl:w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-zinc-900/80 text-cyan-300 transition-none hover:border-cyan-400 hover:text-cyan-400 active:border-cyan-400 disabled:opacity-50 xl:rounded-lg xl:border xl:border-cyan-400/40 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:text-cyan-300 xl:transition-none xl:hover:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
>
  <ArrowUp size={22} strokeWidth={2.5} />
</button>
</div>

      </div>
    </div>
  );
}