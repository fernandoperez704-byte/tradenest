"use client";

import type { InfoPanelContent } from "@/app/simulator/components/InfoPanel";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useGabyVoice } from "@/app/simulator/voice/gabyVoice";
import { getRejectionEducation } from "@/lib/gabyMarketIntelligence";
import { saveGabyConversation, getGabyConversations } from "@/lib/gaby/memory/conversationStorage";

import { latestTradeNestXUpdate } from "@/lib/gaby/core/tradenestxUpdates";
import { useClerk, useUser } from "@clerk/nextjs";

import {
  completeSnapshot,
  isSnapshotComplete,
} from "@/lib/gabySnapshot/snapshot";


const GABY_CONVERSATION_CONTEXT_VERSION = 1;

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
  positions: any;
  spotPositionFacts: any;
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
  currentPrice?: number;
  priceChange24h?: number | null;
  priceHigh24h?: number | null;
  priceLow24h?: number | null;
  history?: any[];
  priceLocation?: string | null;
  strongestPattern?: any;
  detectedTrendline?: any;
  manualHorizontalLines?: Array<{ price: number }>;
  manualTrendLines?: Array<{
    id: string;
    start: { time: any; price: number };
    end: { time: any; price: number };
  }>;
  manualFibonacciDrawings?: Array<{
    id: string;
    start: { time: any; price: number };
    end: { time: any; price: number };
    levels: Array<{ ratio: number; price: number }>;
  }>;
  manualPriceRangeMeasurements?: Array<{
    id: string;
    start: { time: any; price: number };
    end: { time: any; price: number };
    priceChange: number;
    percentageChange: number;
    direction: "UP" | "DOWN" | "FLAT";
  }>;
  onAnalysisComplete?: (
  subject: string | null
) => void;


onChartCommand?: (command: any) => void;
onInfoPanelCommand?: (command: any) => void;
infoPanelContent?: InfoPanelContent | null;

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
  currentPrice,
  priceChange24h,
  priceHigh24h,
  priceLow24h,
  history,
  priceLocation,
  strongestPattern,
detectedTrendline,
manualHorizontalLines,
manualTrendLines,
manualFibonacciDrawings,
manualPriceRangeMeasurements,
onAnalysisComplete,
onChartCommand,
onInfoPanelCommand,
infoPanelContent,
chartHighlightState,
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
const isMountedRef = useRef(false);

const experimentOpen = process.env.NODE_ENV === "development";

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
  experimentOpen &&
  deferredChartAnalysis?.originalAnswer === answer
    ? deferredChartAnalysis
    : null;

const chartAnalysisSummary =
  activeChartAnalysis?.command.content.description?.trim() ?? "";

const displayedAnswer =
  experimentOpen &&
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

const experimentPendingRef = useRef(false);

const experimentChartRef = useRef({
  mode,
  selectedCoin,
  selectedTimeframe,
});

useEffect(() => {
  experimentChartRef.current = {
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

const previousTimeframeRef = useRef(selectedTimeframe);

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

const [conversationHistory, setConversationHistory] = useState<any[]>([]);
const [lastMarketAnalysisQuestion, setLastMarketAnalysisQuestion] = useState<string | null>(null);
  const [lastReferencedLevel, setLastReferencedLevel] = useState<any>(null);
  const [lastTopic, setLastTopic] = useState<string | null>(null);

  const [conversationState, setConversationState] = useState<{
    intent: string | null;
    subject: string | null;
    mode: string | null;
    awaitingFollowUp: boolean;
  }>({
    intent: null,
    subject: null,
    mode: null,
    awaitingFollowUp: false,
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

const tradingExperience =
  longTermMemory.importantContext
    .find((item) => item.startsWith("Trading experience:"))
    ?.replace("Trading experience:", "")
    .trim() || "UNKNOWN";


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

        if (Array.isArray(memory.conversationHistory))
          setConversationHistory(memory.conversationHistory.slice(-12));

        setLastTopic(memory.lastTopic ?? null);
        setLastReferencedLevel(memory.lastReferencedLevel ?? null);

        if (memory.conversationState)
          setConversationState(memory.conversationState);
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

useEffect(() => {
  if (!user?.id || !isPaid || !gabyMemoryLoaded) return;

  fetch("/api/gaby-memory", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "SAVE_MEMORY",
      expectedUserId: user.id,
      memory: {
        conversationHistory: conversationHistory.slice(-12),
        lastTopic,
        lastReferencedLevel,
        conversationState,
      },
    }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to save Gaby memory");
      }
    })
    .catch((error) =>
      console.error("Failed to save Gaby memory:", error)
    );
}, [
  user?.id,
  isPaid,
  gabyMemoryLoaded,
  conversationHistory,
  lastTopic,
  lastReferencedLevel,
  conversationState,
]);

  function getConversationIntent(message: string) {
    const text = message.trim().toLowerCase();

    const acknowledgementWords = [
      "ok",
      "okay",
      "yes",
      "yep",
      "yup",
      "cool",
      "nice",
      "got it",
      "understood",
      "makes sense",
    ];

    if (acknowledgementWords.includes(text)) {
      return "CONVERSATION_ACKNOWLEDGEMENT";
    }

    const thankWords = [
  "thanks",
  "thank you",
  "thank",
  "ty",
  "thx",
  "thk",
];

    if (thankWords.includes(text)) {
      return "CONVERSATION_THANKS";
    }

    const greetingWords = [
      "hi",
      "hello",
      "hey",
      "good morning",
      "good afternoon",
      "good evening",
    ];

    if (greetingWords.includes(text)) {
      return "CONVERSATION_GREETING";
    }

    const farewellWords = [
      "bye",
      "goodbye",
      "see you",
      "talk later",
      "good night",
    ];

    if (farewellWords.includes(text)) {
      return "CONVERSATION_FAREWELL";
    }


    const isMarketNewsQuestion =
      /\b(news|headlines?|market brief)\b/.test(text) &&
      !/\b(predict|prediction|should i buy|should i sell|will bitcoin|will btc|will the market)\b/.test(text);

    const isDailyMarketOverviewQuestion =
      /^(?:gaby[,\s]+)?(?:what do we have today|what's happening in the markets today|what is happening in the markets today|what happened in the markets today)[?.!]*$/.test(text);

    if (
      isMarketNewsQuestion ||
      isDailyMarketOverviewQuestion
    ) {
      return "MARKET_NEWS";
    }

    if (
      conversationState.awaitingFollowUp &&
      conversationState.intent === "MARKET_NEWS" &&
      /^(explain (that|this|more)|how does (that|this|it)\b|what does (that|this|it) mean)/.test(text)
    ) {
      return "FOLLOW_UP";
    }



if (
  text.includes("trade report") ||
  text.includes("trades report") ||
  text.includes("trader report") ||
  text.includes("development report") ||
  text.includes("progress report") ||
  text.includes("last trades") ||
  text.includes("last 10 trades") ||
  text.includes("last ten trades") ||
  text.includes("last 20 trades") ||
  text.includes("how am i") ||
  text.includes("how's my trading") ||
  text.includes("how is my trading") ||
  text.includes("overall performance") ||
  text.includes("overall review") ||
  text.includes("overall progress") ||
  text.includes("improving") ||
  text.includes("getting better") ||
  text.includes("my strengths") ||
  text.includes("my weaknesses") ||
  text.includes("what should i improve") ||
  text.includes("what should i work on") ||
  text.includes("consistency") ||

text.includes("exit management") ||
text.includes("my exit management") ||
text.includes("exit efficiency") ||
text.includes("my exit efficiency") ||
text.includes("trade management") ||
text.includes("my trade management") 

) {
  return "TRADER_DEVELOPMENT";
}

if (
  text.includes("review my trade") ||
  text.includes("review my last trade") ||
  text.includes("last trade") ||
  text.includes("my last trade")
) {
  return "TRADE_REVIEW";
}


if (
  (text.includes("btc") &&
    (
      text.includes("go up") ||
      text.includes("going up") ||
      text.includes("goin up") ||
      text.includes("go down") ||
      text.includes("going down") ||
      text.includes("goin down")
    )) ||
  text.includes("will btc") ||
  text.includes("will bitcoin") ||
  text.includes("where is btc going") ||
  text.includes("is btc going to") ||
  text.includes("will the market") ||
  text.includes("price prediction") ||
  text.includes("predict")
) {
  return "PRICE_PREDICTION";
}

if (
  text.includes("what price to buy") ||
  text.includes("prices to buy") ||
  text.includes("where should i buy") ||
  text.includes("where to buy") ||
  text.includes("when should i buy") ||
  text.includes("when to buy") ||
  text.includes("what should i buy") ||
  text.includes("tell me what to buy") ||
  text.includes("tell me when to buy") ||
  text.includes("tell me at what prices to buy") ||
  text.includes("buy price") ||
  text.includes("good buy") ||
  text.includes("good entry") ||
  text.includes("good long") ||
  text.includes("good short")
) {
  return "SIGNAL_REQUEST";
}

    if (
      conversationState.awaitingFollowUp &&
      conversationState.intent === "MARKET_NEWS" &&
      /^(why|how|tell me more|more details|what happened next)\b/.test(text)
    ) {
      return "FOLLOW_UP";
    }

    const followUps = [
      "why",
      "how",
      "explain more",
      "more details",
      "what do you mean",
      "explain that",
      "that",
      "this",
      "can you explain",
    ];

if (
  followUps.some(
    (word) =>
      text === word ||
      text.startsWith(`${word} `)
  )
) {
  return "FOLLOW_UP";
}

    return "GENERAL_QUESTION";
  }

  function getConversationSubject(message: string) {
    const text = message.trim().toLowerCase();

    if (text.includes("rsi")) return "RSI";

    if (
      text.includes("moving average") ||
      text.includes("ma7") ||
      text.includes("ma 7") ||
      text.includes("ma25") ||
      text.includes("ma 25") ||
      text.includes("ma99") ||
      text.includes("ma 99")
    ) {
      return "MOVING_AVERAGES";
    }

    if (text.includes("volume")) return "VOLUME";
    if (text.includes("momentum")) return "MOMENTUM";
if (/\bsupport\b/.test(text)) return "SUPPORT";
if (/\bresistance\b/.test(text)) return "RESISTANCE";

if (
  text.includes("direction") ||
  text.includes("bullish") ||
  text.includes("bearish") ||
  text.includes("transition")
) {
  return "DIRECTION";
}

if (text.includes("pattern")) return "PATTERN";
    if (text.includes("bounce pressure")) return "BOUNCE_PRESSURE";
    if (text.includes("fall force")) return "FALL_FORCE";
    if (text.includes("move condition")) return "MOVE_CONDITION";
    if (text.includes("market state")) return "MARKET_STATE";
if (text.includes("leverage")) return "LEVERAGE";
if (text.includes("liquidation")) return "LIQUIDATION";
if (text.includes("margin")) return "MARGIN";
if (text.includes("review")) return "TRADE_REVIEW";

if (
  text.includes("position") ||
  text.includes("open trade") ||
  text.includes("current trade")
) {
  return "CURRENT_POSITION";
}

return null;
  }

  // Shared single-source filtering method for extracting the target trade context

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

function getMarketModeLabel(value: string) {
  if (value === "COINBASE_FUTURES") return "US Coinbase Futures";
  if (value === "FUTURES") return "Offshore Futures";
  if (value === "SPOT") return "Crypto Spot";
  if (value === "STOCKS") return "US Stocks";

  return value;
}

  const getLatestReviewedTrade = useCallback(() => {
  const isFuturesMode =
    mode === "FUTURES" || mode === "COINBASE_FUTURES";

  const sourceArray =
    isFuturesMode
      ? futuresHistory
      : mode === "STOCKS"
      ? stockHistory
      : trades;

  const closedTrades = sourceArray.filter((trade) => {
    const isSymbolMatch =
      mode === "STOCKS"
        ? trade.symbol === selectedCoin
        : trade.coin === selectedCoin;

    const isClosed =
      isFuturesMode
        ? trade.status !== "OPEN"
        : mode === "STOCKS"
        ? trade.type === "SELL"
        : ["SELL", "TAKE PROFIT", "STOP LOSS"].includes(trade.type);

    const hasReviewData = !!(trade.review || trade.automaticReview);

    return isSymbolMatch && isClosed && hasReviewData;
  });

  return [...closedTrades].sort((a, b) => {
    const timeA = new Date(a.closedAt ?? a.time ?? 0).getTime();
    const timeB = new Date(b.closedAt ?? b.time ?? 0).getTime();
    return timeB - timeA;
  })[0];
}, [mode, futuresHistory, stockHistory, trades, selectedCoin]);

async function persistCompletedTradeReviewSnapshot(completedSnapshot: any) {
  if (!isMountedRef.current) return;
  if (!completedSnapshot?.snapshotId) return;

    // Optimized: Only map scan on the track arrays tied to the active mode state
    if (
  mode === "FUTURES" ||
  mode === "COINBASE_FUTURES"
) {
      setFuturesHistory((prev: any[]) =>
        prev.map((trade) =>
          trade.snapshotId === completedSnapshot.snapshotId
            ? {
                ...trade,
                automaticReview: completedSnapshot,
                review: completedSnapshot,
              }
            : trade
        )
      );
    } else {
      setTrades((prev: any[]) =>
        prev.map((trade) =>
          trade.snapshotId === completedSnapshot.snapshotId
            ? {
                ...trade,
                review: completedSnapshot,
              }
            : trade
        )
      );
    }
    if (!isPaid || !user?.id) return;

    const response = await fetch("/api/simulator-trade-reviews", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "UPDATE_REVIEW",
        expectedUserId: user.id,
        completedSnapshot,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to update completed trade review");
    }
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

const processLongTermMemory = useCallback(
  async (userMessage: string, gabyMessage: string) => {
    if (!isMountedRef.current) return;
    if (!user?.id || !isPaid || !gabyMemoryLoaded) return;

    try {
      const res = await fetch("/api/gaby-memory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expectedUserId: user.id,
          userMessage,
          gabyMessage,
        }),
      });

      if (!res.ok) return;

      const data = await res.json();

      if (!isMountedRef.current) return;
      if (data.longTermMemory) {
        setLongTermMemory(data.longTermMemory);
      }

      return data.memoryAction;
    } catch (error) {
      console.error("Failed to process Gaby long-term memory:", error);
    }

  },
  [
    user?.id,
    isPaid,
    gabyMemoryLoaded,
  ]
);


  async function askExperimentalGaby(customQuestion: string) {
    if (
      process.env.NODE_ENV !== "development" ||
      !user?.id ||
      !isMountedRef.current ||
      experimentPendingRef.current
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

    experimentPendingRef.current = true;
    setLoading(true);
    setUpgradeRequired(false);

    try {
      const response = await fetch("/api/gaby-experiment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages,
          expectedUserId: user.id,
          memoryProcessingEnabled: isPaid && gabyMemoryLoaded,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,

          infoPanelContext: infoPanelContent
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
            marketMode: mode,
            selectedCoin,
            selectedTimeframe,
            currentPrice,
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
            strongestPattern,
            marketState: marketIntelligence?.marketState,
            controlStrength: marketIntelligence?.controlStrength,
            moveCondition: marketIntelligence?.moveCondition,
            maStructureExtension: marketIntelligence?.maStructureExtension,
            fallForce: marketIntelligence?.fallForce,
            bouncePressure: marketIntelligence?.bouncePressure,
            momentumStage: marketIntelligence?.momentumStage,
            marketConviction: marketIntelligence?.marketConviction,
            patternAnalysis: marketIntelligence?.patternAnalysis,

            manualHorizontalLines: manualHorizontalLines ?? [],
            manualTrendLines: manualTrendLines ?? [],
            manualFibonacciDrawings: manualFibonacciDrawings ?? [],
            manualPriceRangeMeasurements:
              manualPriceRangeMeasurements ?? [],

            chartHighlightState: chartHighlightState ?? {
              visible: false,
              pinned: false,
              type: null,
              price: null,
            },
          },

          positionContext: {
            ...experimentPortfolioContext,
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
        throw new Error(data.error || "Experimental request failed.");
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

      let gabyAnswer = data.answer;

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

      const activeChart = experimentChartRef.current;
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
          }
        } else {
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

      if (panelCommand?.action === "SHOW") {
        if (panelCommand.type === "TRADER_REPORT") {
          if (normalizedTradeReviews.length >= 20) {
            onInfoPanelCommand?.({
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
          }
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
            onInfoPanelCommand?.({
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
          } else {
            gabyAnswer +=
              "\n\nThe corresponding trade review panel is not available in the loaded simulator history.";
          }
        } else {
          onInfoPanelCommand?.(panelCommand);
        }
      } else if (panelCommand?.action === "CLOSE") {
        onInfoPanelCommand?.(panelCommand);
      }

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
      experimentPendingRef.current = false;

      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }

  const askGaby = useCallback(async (
  customQuestion?: string,
  reviewOverride?: any,
  options?: {
    internal?: boolean;
    panelAlreadyOpened?: boolean;
    marketAction?: "NEAREST_SUPPORT" | "NEAREST_RESISTANCE" | "MARKET_DIRECTION";
  }
) => {
    if (!isMountedRef.current) return;

    if (experimentOpen) {
      if (options?.internal) return;
      if (!requireSignIn()) return;

      return await askExperimentalGaby(
        customQuestion ?? question
      );
    }

    let panelHandled = options?.panelAlreadyOpened ?? false;

    const handleInfoPanelCommand = (command: any) => {
      if (!command || command.action === "NONE") return;

      panelHandled = true;

      if (command.action === "SHOW" && command.type === "TRADER_REPORT") {
        onInfoPanelCommand?.({
          ...command,
          subtitle: "Spot • Futures • Stocks",
          description: "Verified performance data from your TradeNestX simulator history and Trader Development engines.",
          data: {
            engines: traderDevelopmentEngines,
            reviews: normalizedTradeReviews,
            trades,
            futuresHistory,
            stockHistory,
          },
        });
        return;
      }

      onInfoPanelCommand?.(command);
    };

    let finalQuestion = customQuestion || question;
    const memoryUserMessage = finalQuestion.trim();
    let reviewSnapshot = reviewOverride || null;
let reviewTradeRecord: any = null;
    if (!finalQuestion.trim()) return;

const normalizedInput =
  finalQuestion.trim().toLowerCase();

const isFullTraderReportRequest =
  /(?:trade report|trades report|trader report|development report|progress report)/.test(normalizedInput) &&
  !/\blast\b|\brecent\b/.test(normalizedInput);

const isReportCoaching =
  isFullTraderReportRequest &&
  normalizedTradeReviews.length >= 20 &&
  !options?.internal;

if (isReportCoaching) {
  finalQuestion =
    "What area should I improve most based on my trading performance?";
}

  
    const originalQuestion = finalQuestion.trim().toLowerCase();
    let conversationIntent = getConversationIntent(finalQuestion);

    if (
      !options?.internal &&
      conversationIntent === "MARKET_NEWS"
    ) {
      setLastMarketAnalysisQuestion(null);
    } else if (
      !options?.internal &&
      conversationIntent !== "FOLLOW_UP" &&
      /\b(support|resistance|direction|structure|trend|momentum|market view)\b/.test(originalQuestion)
    ) {
      setLastMarketAnalysisQuestion(finalQuestion);
    }

// If we're already in a conversation and this doesn't look like
// a brand-new topic, keep using the current intent.
if (
  conversationState.awaitingFollowUp &&
  conversationState.intent &&
  conversationIntent === "FOLLOW_UP"
) {
  conversationIntent = conversationState.intent;
}

console.log("QUESTION:", finalQuestion);
console.log("INTENT:", conversationIntent);

const wantsMultiTradeReview =
  originalQuestion.includes("10") ||
  originalQuestion.includes("20") ||
  originalQuestion.includes("last 10") ||
  originalQuestion.includes("last 20") ||
  originalQuestion.includes("recent trades") ||
  originalQuestion.includes("all trades") ||
  originalQuestion.includes("overall") ||
  originalQuestion.includes("performance") ||
  originalQuestion.includes("progress");

    if (
      conversationIntent === "TRADE_REVIEW" &&
      !wantsMultiTradeReview &&
      !reviewSnapshot
    ) {
const latestTrade = getLatestReviewedTrade();
reviewTradeRecord = latestTrade;

reviewSnapshot =
  latestTrade?.review ||
  latestTrade?.automaticReview ||
  null;
    }
    
let conversationSubject =
  conversationIntent === "MARKET_NEWS"
    ? "MARKET_NEWS"
    : conversationIntent === "PERSONALIZED_COACHING"
      ? null
      : getConversationSubject(finalQuestion);


let currentTopic = lastTopic;

if (originalQuestion.includes("support")) {
  currentTopic = "SUPPORT";
}

if (originalQuestion.includes("resistance")) {
  currentTopic = "RESISTANCE";
}

if (
  originalQuestion.includes("direction") ||
  originalQuestion.includes("bullish") ||
  originalQuestion.includes("bearish") ||
  originalQuestion.includes("transition")
) {
  currentTopic = "DIRECTION";
}

if (
  originalQuestion.includes("review") ||
  originalQuestion.includes("trade") ||
  originalQuestion.includes("entry")
) {
  currentTopic = "REVIEW";
}

setLastTopic(currentTopic);

    if (originalQuestion.includes("support")) {
      setLastReferencedLevel({
        type: "SUPPORT",
        index: 0,
      });
    }

    if (originalQuestion.includes("resistance")) {
      setLastReferencedLevel({
        type: "RESISTANCE",
        index: 0,
      });
    }

const isInitialTradeReviewRequest =
  conversationIntent === "TRADE_REVIEW" &&
  (
    originalQuestion.includes("review") ||
    originalQuestion.includes("last trade")
  );

if (
  isInitialTradeReviewRequest &&
  isSnapshotComplete(reviewSnapshot)
) {
  handleInfoPanelCommand({
    action: "SHOW",
    type: "TRADE_REVIEW",
    title: `Trade Review — ${selectedCoin}`,
    subtitle: `${getMarketModeLabel(mode)} • ${reviewSnapshot.engine?.timeframe || selectedTimeframe || "—"}`,
    description: "Verified review facts from the TradeNestX Trade Review Engine.",
    data: {
      review: reviewSnapshot,
      trade: reviewTradeRecord,
    },
  });
}

    setLoading(true);

    try {

let savedConversations: Awaited<
  ReturnType<typeof getGabyConversations>
> = [];

let latestLongTermMemory = longTermMemory;

if (user?.id && isPaid) {
  const [conversationsResult, memoryResult] =
    await Promise.allSettled([
      getGabyConversations(
        user.id,
        new Date(0),
        new Date()
      ),

      fetch("/api/gaby-memory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "GET_MEMORY",
          expectedUserId: user.id,
        }),
      }).then(async (response) => {
        if (!response.ok) {
          throw new Error(
            "Failed to synchronize Gaby memory"
          );
        }

        return response.json();
      }),
    ]);

  if (!isMountedRef.current) return;

  if (conversationsResult.status === "fulfilled") {
    savedConversations = conversationsResult.value;
  } else {
    console.error(
      "Gaby conversation retrieval failed:",
      conversationsResult.reason
    );
  }

  if (memoryResult.status === "fulfilled") {
    const { memory } = memoryResult.value;

    if (memory?.longTermMemory) {
      latestLongTermMemory = memory.longTermMemory;
      setLongTermMemory(latestLongTermMemory);
    }
  } else {
    console.error(
      "Gaby memory synchronization failed:",
      memoryResult.reason
    );
  }
}

if (!isMountedRef.current) return;

console.log("GABY MARKET DEBUG", {
  direction: movingAverageAnalysis?.direction,
  structure: marketIntelligence?.structure,
  timeframe: selectedTimeframe,
});

      const res = await fetch("/api/gaby-simulator", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expectedUserId: user?.id ?? null,
          question: finalQuestion,
          marketAction: options?.marketAction ?? null,
          memoryUserMessage,
          memoryProcessingEnabled:
            !!user?.id &&
            isPaid &&
            gabyMemoryLoaded &&
            !options?.internal,
          lastReferencedLevel,
          lastReviewData: reviewSnapshot,
          conversationHistory: conversationHistory
            .filter(
              (turn) =>
                turn?.contextVersion === GABY_CONVERSATION_CONTEXT_VERSION
            )
            .slice(-8),
          savedConversations,
longTermMemory: latestLongTermMemory,
simulatorContext: {
  userId,
  userFirstName: user?.firstName || null,
  conversationIntent,
  conversationSubject,
  conversationState,
  isReportCoaching,
  lastTopic: currentTopic,

traderDevelopmentEngines,
personalizedReviewFacts: buildPersonalizedReviewFacts(),
traderReportFacts: buildTraderReportFacts(),

mode,
selectedCoin,
balance,
  marginUsed,
  selectedTimeframe,
  currentPrice,
  priceChange24h,
  priceHigh24h,
  priceLow24h,
  history: history?.slice(-200) ?? [],
  rejectionEducation:
    selectedTimeframe && history?.length
      ? getRejectionEducation(history, selectedTimeframe)
      : null,
priceLocation,
strongestPattern,
detectedTrendline,
manualHorizontalLines: manualHorizontalLines ?? [],
manualTrendLines: manualTrendLines ?? [],
manualFibonacciDrawings: manualFibonacciDrawings ?? [],
manualPriceRangeMeasurements: manualPriceRangeMeasurements ?? [],

  chartHighlightState: chartHighlightState ?? {
    visible: false,
    pinned: false,
    type: null,
    price: null,
  },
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
            patternAnalysis: marketIntelligence?.patternAnalysis,
            momentumAnalysis: marketIntelligence?.momentumAnalysis,
            volumeAnalysis: marketIntelligence?.volumeAnalysis,
            rsiAnalysis: marketIntelligence?.rsiAnalysis,
            
            marketAnalysisSummary,
            marketState: marketIntelligence?.marketState,
            controlStrength: marketIntelligence?.controlStrength,
            moveCondition: marketIntelligence?.moveCondition,
            maStructureExtension: marketIntelligence?.maStructureExtension,
            fallForce: marketIntelligence?.fallForce,
            bouncePressure: marketIntelligence?.bouncePressure,
            momentumStage: marketIntelligence?.momentumStage,
trades: trades.slice(-5),
futuresHistory: futuresHistory.slice(-5),

positions,
spotPositionFacts,
futuresPositions,
futuresPositionManagement,
          },
        }),
      });

const data = await res.json();

if (!isMountedRef.current) return;

console.log("GABY CHART COMMAND:", data.chartCommand);
console.log("GABY PANEL COMMAND:", data.panelCommand);

let gabyAnswer =
  data.answer || "Gaby could not respond right now.";

if (!options?.internal && res.ok && !data.upgradeRequired) {
  let memoryAction;

  if (data.memoryProcessed === true) {
    memoryAction = data.memoryAction;

    if (data.longTermMemory) {
      setLongTermMemory(data.longTermMemory);
    }
  } else {
    memoryAction = await processLongTermMemory(
      memoryUserMessage,
      gabyAnswer
    );
  }

  if (!isMountedRef.current) return;

  if (memoryAction?.explicitRequest === true) {
    if (memoryAction.action === "ADD") {
      gabyAnswer += `\n\nI'll remember that.`;
    } else if (memoryAction.action === "UPDATE") {
      gabyAnswer += `\n\nI've updated what I remember.`;
    } else if (memoryAction.action === "REMOVE") {
      gabyAnswer += `\n\nI've removed that from my memory.`;
    }
  }

}

setAnswer(gabyAnswer);
setUpgradeRequired(Boolean(data.upgradeRequired));

if (
  res.ok &&
  !data.upgradeRequired &&
  data.chartCommand &&
  data.chartCommand.action !== "NONE"
) {
  onChartCommand?.(data.chartCommand);
}

handleInfoPanelCommand(data.panelCommand);

if (reviewSnapshot && !reviewSnapshot.gaby?.generated) {
  const completedSnapshot = completeSnapshot(reviewSnapshot, gabyAnswer);
  await persistCompletedTradeReviewSnapshot(completedSnapshot);

  if (!isMountedRef.current) return;

  if (conversationIntent === "TRADE_REVIEW") {
    handleInfoPanelCommand({
      action: "SHOW",
      type: "TRADE_REVIEW",
      title: `Trade Review — ${selectedCoin}`,
      subtitle: `${getMarketModeLabel(mode)} • ${completedSnapshot.engine?.timeframe || selectedTimeframe || "—"}`,
      description: "Verified review facts from the TradeNestX Trade Review Engine.",
      data: {
  review: completedSnapshot,
  trade: reviewTradeRecord,
},
    });
  }
}

if (
  res.ok &&
  !data.upgradeRequired &&
  !options?.internal &&
  !panelHandled
) {
  onInfoPanelCommand?.({ action: "CLOSE" });
}

// ✨ Check for either a new subject OR an existing active conversation thread
if (
  !(options?.internal && conversationState.intent === "MARKET_NEWS") &&
  (conversationSubject || conversationState.awaitingFollowUp)
) {
  setConversationState({
    intent: conversationIntent,
    // Keep the previous subject if the current follow-up query didn't mention a new one
    subject:
      conversationSubject ||
      (conversationState.subject === "MARKET_NEWS" &&
      conversationIntent !== "MARKET_NEWS"
        ? null
        : conversationState.subject),
    mode:
      conversationIntent === "EDUCATION" ? "TEACHING" :
      conversationIntent === "COACHING" ? "COACHING" :
      conversationIntent === "MARKET_ANALYSIS" ? "ANALYSIS" :
      conversationIntent === "SIMULATOR_HELP" ? "SIMULATOR_HELP" :
      conversationIntent === "TRADE_REVIEW" ? "TRADE_REVIEW" :
      conversationIntent === "TRADER_DEVELOPMENT" ? "TRADER_DEVELOPMENT" : "GENERAL",
    awaitingFollowUp: true,
  });
}

    if (!options?.internal) {
      setConversationHistory((prev) => [
        ...prev.slice(-7),
        {
          user: finalQuestion,
          gaby: gabyAnswer,
          contextVersion: GABY_CONVERSATION_CONTEXT_VERSION,
        },
      ]);

      if (user?.id && isPaid && res.ok && !data.upgradeRequired) {
        void saveGabyConversation({
          userId: user.id,
          question: finalQuestion,
          answer: gabyAnswer,
          topic: conversationSubject,
        }).catch((error) => {
          console.error("Failed to save Gaby conversation:", error);
        });
      }


    }

      setQuestion("");
    } catch (error) {
      setAnswer("Gaby is having trouble reviewing the simulator right now.");
    } finally {
      setLoading(false);
    }
  }, [
  experimentOpen,
  askExperimentalGaby,
  question,
  lastReferencedLevel,
  conversationHistory,
  longTermMemory,
  userId,
  conversationState,
  lastTopic,
  mode,
  selectedCoin,
  balance,
  marginUsed,
  selectedTimeframe,
  currentPrice,
  priceChange24h,
  priceHigh24h,
  priceLow24h,
  history,
priceLocation,
strongestPattern,
detectedTrendline,
manualHorizontalLines,
manualTrendLines,
manualFibonacciDrawings,
manualPriceRangeMeasurements,
movingAverageAnalysis,
  marketIntelligence,
  marketAnalysisSummary,
trades,
futuresHistory,
stockHistory,
normalizedTradeReviews,
traderDevelopmentEngines,
positions,
spotPositionFacts,
futuresPositions,
futuresPositionManagement,
  getLatestReviewedTrade,
  processLongTermMemory,
  user?.id,
  isPaid,
  gabyMemoryLoaded,

  onChartCommand,
  onInfoPanelCommand,
  chartHighlightState,
]);

useEffect(() => {
  if (!selectedTimeframe) return;
  if (previousTimeframeRef.current === selectedTimeframe) return;

  if (!lastMarketAnalysisQuestion) {
    previousTimeframeRef.current = selectedTimeframe;
    return;
  }

  if (loading) return;

  previousTimeframeRef.current = selectedTimeframe;

  void askGaby(lastMarketAnalysisQuestion, undefined, {
    internal: true,
  });
}, [selectedTimeframe, lastMarketAnalysisQuestion, loading, askGaby]);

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

  function reviewTrade() {
    console.log("========== REVIEW START ==========");
    console.log("Mode:", mode);
    console.log("Selected Coin:", selectedCoin);

    console.log(
      "FUTURES HISTORY",
      futuresHistory.map((trade) => ({
        coin: trade.coin,
        status: trade.status,
        pnl: trade.pnl,
        snapshotId: trade.snapshotId,
        hasReview: !!trade.review,
        hasAutomaticReview: !!trade.automaticReview,
        reviewGenerated: trade.review?.gaby?.generated,
        automaticGenerated: trade.automaticReview?.gaby?.generated,
      }))
    );

    console.log(
      "Spot Trades",
      trades.map((trade) => ({
        type: trade.type,
        status: trade.status,
        pnl: trade.pnl,
        snapshotId: trade.snapshotId,
        hasReview: !!trade.review,
        hasAutomaticReview: !!trade.automaticReview,
      }))
    );

    const latestTrade = getLatestReviewedTrade();
    console.log("LATEST TRADE", latestTrade);
    console.log("HAS REVIEW", !!latestTrade?.review);
    console.log("HAS AUTOMATIC REVIEW", !!latestTrade?.automaticReview);

    if (!latestTrade) {
      setAnswer(
        `Complete a ${selectedCoin} practice trade first so I can review it.`
      );
      return;
    }

    const reviewSnapshot = latestTrade.review || latestTrade.automaticReview;

    if (!reviewSnapshot) {
      setAnswer(
        "No completed trade with a saved review was found yet. Close a new TP or SL trade after the snapshot fix."
      );
      return;
    }

    console.log("LATEST TRADE", latestTrade);
    console.log("REVIEW SNAPSHOT", reviewSnapshot);
    console.log("SNAPSHOT COMPLETE", isSnapshotComplete(reviewSnapshot));

    const review = reviewSnapshot.engine?.review;

    if (!review) {
      setAnswer(
        "This trade does not have a completed deterministic review yet."
      );
      return;
    }

onInfoPanelCommand?.({
  action: "SHOW",
  type: "TRADE_REVIEW",
  title: `Trade Review — ${latestTrade.coin || selectedCoin}`,
  subtitle: `${getMarketModeLabel(mode)} • ${reviewSnapshot.engine?.timeframe || selectedTimeframe || "—"}`,
  description: "Verified review facts from the TradeNestX Trade Review Engine.",
  data: {
  review: reviewSnapshot,
  trade: latestTrade,
},
});

    setAnswer(
      `${review.explanation}\n\n${review.context}\n\nLesson: ${review.lesson}`
    );
  }

return (
  <div className="relative rounded-3xl border border-cyan-400/20 bg-[#0f172a]/90 p-5 shadow-[0_0_35px_rgba(34,211,238,0.08)]">
    <button
      onClick={onClose}
      className="absolute right-8 top-7 z-20 text-sm font-medium text-zinc-400 transition hover:text-white"
    >
      Close
    </button>

    {process.env.NODE_ENV === "development" && user?.id && (
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-cyan-300">
          Gaby
        </span>

        {experimentOpen && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              onConversationEnd?.();
              setExperimentMessages([]);
              setQuestion("");
              setAnswer("Not sure what to ask?");
            }}
            className="text-xs text-zinc-400 hover:text-white disabled:opacity-50"
          >
            New conversation
          </button>
        )}
      </div>
    )}

    <div className="rounded-2xl border border-zinc-800 bg-[#020617] p-5 pr-24 text-base leading-6 text-zinc-200 max-h-[460px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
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
                className="w-full rounded-lg border border-zinc-700 bg-[#0f172a] px-3 py-2 text-left text-sm font-semibold text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300"
              >
                New — I'm just getting started
              </button>

              <button
                onClick={() => selectTradingExperience("SOME")}
                className="w-full rounded-lg border border-zinc-700 bg-[#0f172a] px-3 py-2 text-left text-sm font-semibold text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300"
              >
                Some experience — I understand the basics
              </button>

              <button
                onClick={() => selectTradingExperience("EXPERIENCED")}
                className="w-full rounded-lg border border-zinc-700 bg-[#0f172a] px-3 py-2 text-left text-sm font-semibold text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300"
              >
                Experienced — I'm comfortable with trading concepts
              </button>
            </div>
          </div>
        ) : answer.startsWith("Not sure what to ask?") ? (
          <>
            <p className="mb-4 font-semibold">
              Not sure what to ask? Ask me about:
            </p>

            <div className="grid grid-cols-2 gap-2">
{[
  "Review my last trade",
  "Show my trades report",
  "Where is the nearest support?",
  "Where is the nearest resistance?",
  "What is the overall market direction?",
"Explain Panel",
].map((prompt) => (
  <button
    key={prompt}
    onClick={() => {

if (prompt === "Explain Panel") {
  window.dispatchEvent(new Event("startSimulatorTour"));
  return;
}

if (experimentOpen) {
  void askGaby(prompt);
  return;
}

      // 1. Force the conversation state immediately based on the button action
      if (prompt === "Review my last trade") {
        setConversationState({
          intent: "TRADE_REVIEW",
          subject: "TRADE_REVIEW",
          mode: "TRADE_REVIEW",
          awaitingFollowUp: true,
        });



      } else if (prompt.includes("support") || prompt.includes("resistance") || prompt.includes("direction")) {
        setConversationState({
          intent: "MARKET_ANALYSIS",
          subject: prompt.includes("support") ? "SUPPORT" : prompt.includes("resistance") ? "RESISTANCE" :"DIRECTION",
          mode: "ANALYSIS",
          awaitingFollowUp: true,
        });
      }

      // 2. Run the request thread with the state safely locked down
      askGaby(prompt, undefined, {
        marketAction:
          prompt === "Where is the nearest support?"
            ? "NEAREST_SUPPORT"
            : prompt === "Where is the nearest resistance?"
              ? "NEAREST_RESISTANCE"
              : prompt === "What is the overall market direction?"
                ? "MARKET_DIRECTION"
                : undefined,
      });
    }}
    className={`w-full rounded-lg border border-zinc-700 bg-[#0f172a] px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300 ${
  prompt === "Explain Panel" ? "hidden xl:block" : ""
}`}
  >
    {prompt}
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

    {activeChartAnalysis && onInfoPanelCommand && (
      <button
        type="button"
        onClick={() => {
          const { command, originalAnswer, notices } =
            activeChartAnalysis;

          onInfoPanelCommand(command);

          setPanelPresentation({
            title: command.content.title,
            type: command.content.type,
            originalAnswer,
            notices,
          });

          setDeferredChartAnalysis(null);
        }}
        className="mt-3 rounded-lg border border-cyan-500/40 px-3 py-2 text-sm font-semibold text-cyan-300 hover:border-cyan-400"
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


      <div className="mt-4 flex items-center gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
onKeyDown={(e) => {
  if (e.key !== "Enter") return;

  if (!requireSignIn()) return;

  askGaby();
}}
          placeholder="Ask me about the simulator or review a practice trade."
          className="h-10 min-w-0 flex-1 rounded-xl border border-zinc-800 bg-[#020617] px-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-cyan-400 xl:h-11 xl:px-4 xl:text-sm"
        />

<div className="contents">
  <div className="group relative shrink-0">
  <button
    onClick={toggleVoiceMode}
    className={`h-10 w-10 rounded-xl border text-sm font-bold transition xl:h-11 xl:w-auto xl:px-4 ${
      voiceMode
                  ? "border-[#ff0000] bg-[#111827] text-[#ff0000]"
        : "border-cyan-500/40 bg-[#111827] text-cyan-300 hover:border-cyan-400"
    }`}
  >
    🎙️<span className="hidden xl:inline"> Voice</span>
  </button>

<div className="hidden xl:block">
  <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-64 -translate-x-1/2 rounded-lg border border-cyan-400/20 bg-[#020617] px-3 py-2 text-xs leading-5 text-zinc-300 shadow-xl group-hover:block">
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
  className="h-10 shrink-0 rounded-xl bg-cyan-500 px-3 text-xs font-black text-black hover:bg-cyan-400 disabled:opacity-50 xl:h-11 xl:px-4 xl:text-sm"
>
  Ask
</button>
</div>

      </div>
    </div>
  );
}