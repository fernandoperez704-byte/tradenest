"use client";

import {
  useEffect,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react";

import type {
  AssetSymbol,
  PricePoint,
  Trade,
} from "../types/simulator";

import {
  calculateSpotBuyOrder,
  calculateSpotSale,
  calculateSpotSellOrder,
  getSpotOrderPrice,
  isPositiveOrderNumber,
} from "../data/spotOrderEconomics";

import { reviewTrade } from "@/lib/tradeReview/reviewTrade";
import type { TradeContext } from "@/lib/tradeReview/types";

type MarketMode =
  | "SPOT"
  | "STOCKS"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "GLOBAL_FUTURES";

type SpotPositionFacts = Partial<Record<AssetSymbol, {
  entryPrice: number;
  breakEvenPrice: number;
  requiredPriceMove: number;
  requiredMovePercent: number;
  entryFee: number;
  estimatedExitFee: number;
  estimatedRoundTripFees: number;
}>>;

type SpotPositionManagement = Partial<Record<AssetSymbol, {
  openedAt: string;
  tradeContext?: any;
  highestUnrealizedPnl: number;
  lowestUnrealizedPnl: number;
  highestUnrealizedPercent: number;
  lowestUnrealizedPercent: number;
}>>;

type SpotRiskSettings = Partial<Record<AssetSymbol, {
  takeProfit: number | null;
  stopLoss: number | null;
}>>;

type PendingLimitOrder = {
  coin: AssetSymbol;
  amount: number;
  limitPrice: number;
  side: "BUY" | "SELL" | "LONG" | "SHORT";
  mode: "SPOT" | "FUTURES";
  leverage?: number;
  quantity?: number;
  takeProfit?: number | "";
  stopLoss?: number | "";
} | null;

type SpotTradingOptions = {
  user: { id: string } | null | undefined;
  isPaid: boolean;
  subscriptionLoaded: boolean;
  sessionLoaded: boolean;
  portfolioLoaded: boolean;

  marketMode: MarketMode;
  selectedCoin: AssetSymbol;
  currentPrice: number | undefined;
  history: PricePoint[];
  prices: Partial<Record<AssetSymbol, number>>;

  balance: number;
  marginUsed: number;
  positions: Record<AssetSymbol, number>;
  averagePrices: Record<AssetSymbol, number>;

  spotPositionFacts: SpotPositionFacts;
  spotPositionManagement: SpotPositionManagement;
  spotRiskSettings: SpotRiskSettings;

  orderType: "MARKET" | "LIMIT";
  tradeAmount: number | "";
  limitPrice: number | "";
  takeProfit: number | "";
  stopLoss: number | "";
  pendingLimitOrder: PendingLimitOrder;

  spotMakerFeeRate: number;
  spotTakerFeeRate: number;

  practiceCashBalanceRef: RefObject<number>;

  spotPriceSnapshotRef: RefObject<{
    requestedAt: number;
    prices: Partial<Record<AssetSymbol, number>>;
  } | null>;

  spotPendingFillRef: RefObject<PendingLimitOrder>;
  spotAutomaticSnapshotRef: RefObject<number | null>;
  spotAutomaticCloseInFlightRef: RefObject<boolean>;

  requireSignIn: () => boolean;
  reservePracticeCash: (amount: number) => boolean;
  getCurrentStockReservedCash: () => number;

  buildTradeContext: () => TradeContext;

  buildTradePriceActionContext: (
    history: PricePoint[],
    openedAt?: string
  ) => {
    candlesAnalyzed: number;
    directionChanges: number;
    repeatedSwings: boolean;
  } | null;

  setBalance: (update: number | ((previous: number) => number)) => void;

  setPositions: Dispatch<
    SetStateAction<Record<AssetSymbol, number>>
  >;

  setAveragePrices: Dispatch<
    SetStateAction<Record<AssetSymbol, number>>
  >;

  setSpotPositionFacts: Dispatch<SetStateAction<SpotPositionFacts>>;
  setSpotPositionManagement: Dispatch<SetStateAction<SpotPositionManagement>>;
  setSpotRiskSettings: Dispatch<SetStateAction<SpotRiskSettings>>;
  setPendingLimitOrder: Dispatch<SetStateAction<PendingLimitOrder>>;
  setTradeAmount: Dispatch<SetStateAction<number | "">>;
  setLimitPrice: Dispatch<SetStateAction<number | "">>;
  setTakeProfit: Dispatch<SetStateAction<number | "">>;
  setStopLoss: Dispatch<SetStateAction<number | "">>;
  setMessage: Dispatch<SetStateAction<string>>;
  setTrades: Dispatch<SetStateAction<Trade[]>>;
  setTradeReviews: Dispatch<SetStateAction<any[]>>;
};

export function useSpotTrading({
  user,
  isPaid,
  subscriptionLoaded,
  sessionLoaded,
  portfolioLoaded,
  marketMode,
  selectedCoin,
  currentPrice,
  history,
  prices,
  balance,
  marginUsed,
  positions,
  averagePrices,
  spotPositionFacts,
  spotPositionManagement,
  spotRiskSettings,
  orderType,
  tradeAmount,
  limitPrice,
  takeProfit,
  stopLoss,
  pendingLimitOrder,
  spotMakerFeeRate,
  spotTakerFeeRate,
  practiceCashBalanceRef,
  spotPriceSnapshotRef,
  spotPendingFillRef,
  spotAutomaticSnapshotRef,
  spotAutomaticCloseInFlightRef,
  requireSignIn,
  reservePracticeCash,
  getCurrentStockReservedCash,
  buildTradeContext,
  buildTradePriceActionContext,
  setBalance,
  setPositions,
  setAveragePrices,
  setSpotPositionFacts,
  setSpotPositionManagement,
  setSpotRiskSettings,
  setPendingLimitOrder,
  setTradeAmount,
  setLimitPrice,
  setTakeProfit,
  setStopLoss,
  setMessage,
  setTrades,
  setTradeReviews,
}: SpotTradingOptions) {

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

  if (!isPositiveOrderNumber(ownedAmount)) {
    setMessage(`No ${coin} owned.`);
    return null;
  }

  if (
    !isPositiveOrderNumber(quantity) ||
    !isPositiveOrderNumber(currentPrice)
  ) {
    setMessage("Invalid sale quantity or market price.");
    return null;
  }

  const quantityToClose = Math.min(quantity, ownedAmount);

  const sale = calculateSpotSale(
    quantityToClose,
    currentPrice,
    exitFeeRate
  );

  if (!sale) {
    setMessage("Invalid Spot sale.");
    return null;
  }

  const sellValue = sale.grossProceeds;
  const spotExitFee = sale.exitFee;
  const netSellValue = sale.netProceeds;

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

  const cloudPortfolioBalance =
    practiceCashBalanceRef.current +
    getCurrentStockReservedCash();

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

const nextSpotRiskSettings = { ...spotRiskSettings };

if (ownedAmount - quantityToClose <= 0) {
  delete nextSpotRiskSettings[coin];
}

setSpotRiskSettings(nextSpotRiskSettings);

if (ownedAmount - quantityToClose <= 0) {
  setSpotPositionManagement((prev) => {
    const updated = { ...prev };
    delete updated[coin];
    return updated;
  });
}

if (
  marketMode === "SPOT" &&
  coin === selectedCoin &&
  ownedAmount - quantityToClose <= 0
) {
  setTakeProfit("");
  setStopLoss("");
}

if (reason === "MANUAL") {
  setMessage(
    exitFeeRate === spotMakerFeeRate
      ? `Limit SELL filled for ${coin}`
      : `Sold ${quantityToClose.toLocaleString(undefined, {
          maximumFractionDigits: 12,
        })} ${coin}`
  );
}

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
            balance: cloudPortfolioBalance,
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
            spotRiskSettings: nextSpotRiskSettings,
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
  isPendingFill = false,
  savedRisk?: {
    takeProfit: number | "";
    stopLoss: number | "";
  }
) {

  if (!requireSignIn()) return;

  if (marketMode !== "SPOT") return;

  if (!isPositiveOrderNumber(executionPrice)) {
    setMessage("Loading real market price...");
    return;
  }

  if (
    !isPendingFill &&
    executionOrderType === "LIMIT" &&
    !isPositiveOrderNumber(limitPrice)
  ) {
    setMessage("Enter a valid limit price.");
    return;
  }

  const spotOrder = calculateSpotBuyOrder(
    executionAmount,
    executionPrice,
    executionOrderType
  );

  if (!spotOrder) {
    setMessage("Invalid trade amount.");
    return;
  }

  if (
    !Number.isFinite(practiceCashBalanceRef.current) ||
    practiceCashBalanceRef.current < spotOrder.totalRequired
  ) {
    setMessage("Insufficient balance, including trading fees.");
    return;
  }

  const executionTakeProfit = savedRisk?.takeProfit ?? takeProfit;
  const executionStopLoss = savedRisk?.stopLoss ?? stopLoss;

  if (
    (executionTakeProfit !== "" &&
      !isPositiveOrderNumber(executionTakeProfit)) ||
    (executionStopLoss !== "" &&
      !isPositiveOrderNumber(executionStopLoss))
  ) {
    setMessage("Invalid Take Profit or Stop Loss price.");
    return;
  }

  const quantity = spotOrder.quantity;
  const spotEntryFee = spotOrder.entryFee;


const tradeContext =
  executionCoin === selectedCoin
    ? buildTradeContext()
    : {
        market: {
          coin: executionCoin,
          entryPrice: executionPrice,
          timeframe: null,
        },
        account: {
          balanceAtEntry: balance,
          marginUsedAtEntry: marginUsed,
          marketMode: "SPOT",
        },
        createdAt: new Date().toISOString(),
      };
const tradeId = crypto.randomUUID();

    if (
  !isPendingFill &&
  executionOrderType === "LIMIT" &&
  limitPrice !== "" &&
  executionPrice > Number(limitPrice)
) {
 setPendingLimitOrder({
  coin: selectedCoin,
  amount: Number(tradeAmount),
  limitPrice: Number(limitPrice),
  side: "BUY",
  mode: "SPOT",
  takeProfit: executionTakeProfit,
  stopLoss: executionStopLoss,
});

  setTradeAmount("");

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

    if (!reservePracticeCash(spotOrder.totalRequired)) {
      setMessage("Insufficient balance, including trading fees.");
      return;
    }

    const cloudPortfolioBalance =
      practiceCashBalanceRef.current +
      getCurrentStockReservedCash();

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

const nextSpotRiskSettings = { ...spotRiskSettings };

if (executionTakeProfit === "" && executionStopLoss === "") {
  delete nextSpotRiskSettings[executionCoin];
} else {
  nextSpotRiskSettings[executionCoin] = {
    takeProfit:
      executionTakeProfit !== "" ? executionTakeProfit : null,
    stopLoss:
      executionStopLoss !== "" ? executionStopLoss : null,
  };
}

setSpotRiskSettings(nextSpotRiskSettings);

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
        balance: cloudPortfolioBalance,
        positions: {
          ...positions,
          [executionCoin]: newQty,
        },
        averagePrices: {
          ...averagePrices,
          [executionCoin]: newAvg,
        },
        spotPositionFacts: nextSpotPositionFacts,
        spotRiskSettings: nextSpotRiskSettings,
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

    if (!isPendingFill) {
      setTradeAmount("");
    }

    setMessage(
      isPendingFill
        ? `Limit BUY filled for ${executionCoin}`
        : `Bought $${executionAmount} of ${executionCoin}`
    );


    if (!isPendingFill && executionOrderType === "LIMIT") {
  setLimitPrice("");
}
 }

function sellCoin(sellAll = true) {
  if (!requireSignIn()) return;
  if (marketMode !== "SPOT") return;

  if (!isPositiveOrderNumber(currentPrice)) {
    setMessage("Loading real market price...");
    return;
  }

  const orderPrice = getSpotOrderPrice(
    orderType,
    currentPrice,
    limitPrice
  );

  if (!orderPrice) {
    setMessage("Enter a valid limit price.");
    return;
  }

  const ownedQuantity = positions[selectedCoin];

  const sale = calculateSpotSellOrder(
    tradeAmount,
    orderPrice,
    ownedQuantity,
    orderType,
    sellAll
  );

  if (!sale) {
    setMessage("Invalid sell amount or insufficient asset quantity.");
    return;
  }

  if (
    orderType === "LIMIT" &&
    currentPrice < orderPrice
  ) {
    setPendingLimitOrder({
      coin: selectedCoin,
      amount: sale.grossProceeds,
      quantity: sale.quantity,
      limitPrice: orderPrice,
      side: "SELL",
      mode: "SPOT",
    });

    setTradeAmount("");
    setMessage(`Limit SELL placed for ${selectedCoin} at $${orderPrice}`);
    return;
  }

  void closeSpotPosition({
    coin: selectedCoin,
    quantity: sale.quantity,
    currentPrice,
    reason: "MANUAL",
    exitFeeRate:
      orderType === "LIMIT"
        ? spotMakerFeeRate
        : spotTakerFeeRate,
  });

  setTradeAmount("");

  if (orderType === "LIMIT") {
    setLimitPrice("");
  }
}

useEffect(() => {
  if (
    !user ||
    !subscriptionLoaded ||
    !sessionLoaded ||
    (isPaid && !portfolioLoaded) ||
    spotAutomaticCloseInFlightRef.current
  ) {
    return;
  }

  const snapshot = spotPriceSnapshotRef.current;

  if (
    !snapshot ||
    Date.now() - snapshot.requestedAt > 5000 ||
    spotAutomaticSnapshotRef.current === snapshot.requestedAt
  ) {
    return;
  }

  function closeAutomatically(
    params: Parameters<typeof closeSpotPosition>[0]
  ) {
    spotAutomaticSnapshotRef.current = snapshot!.requestedAt;
    spotAutomaticCloseInFlightRef.current = true;

    void closeSpotPosition(params)
      .catch((error) => {
        console.error("Automatic Spot close failed:", error);
        setMessage("Automatic Spot close failed.");
      })
      .finally(() => {
        spotAutomaticCloseInFlightRef.current = false;
      });
  }

  // Check risk settings first using verified Spot prices.

  if (marketMode !== "COINBASE_FUTURES") {
    for (const [coin, quantity] of Object.entries(positions)) {
      const asset = coin as AssetSymbol;
      const current = snapshot.prices[asset];
      const risk = spotRiskSettings[asset];

      if (
        !isPositiveOrderNumber(quantity) ||
        !isPositiveOrderNumber(current) ||
        !risk
      ) {
        continue;
      }

      const takeProfitHit =
        isPositiveOrderNumber(risk.takeProfit) &&
        current >= risk.takeProfit;

      const stopLossHit =
        isPositiveOrderNumber(risk.stopLoss) &&
        current <= risk.stopLoss;

      if (!takeProfitHit && !stopLossHit) continue;

      setMessage(
        `${takeProfitHit ? "Take Profit" : "Stop Loss"} hit on ${asset}`
      );

      closeAutomatically({
        coin: asset,
        quantity,
        currentPrice: current,
        reason: takeProfitHit ? "TP" : "SL",
        exitFeeRate: spotTakerFeeRate,
      });

      return;
    }
  }

  // Execute pending Spot orders only in the Spot simulator.

  if (
    marketMode !== "SPOT" ||
    !pendingLimitOrder ||
    pendingLimitOrder.mode !== "SPOT" ||
    spotPendingFillRef.current === pendingLimitOrder
  ) {
    return;
  }

  const savedOrder = pendingLimitOrder;
  const current = snapshot.prices[savedOrder.coin];

  if (
    !isPositiveOrderNumber(current) ||
    !isPositiveOrderNumber(savedOrder.limitPrice)
  ) {
    return;
  }

  const triggered =
    (savedOrder.side === "BUY" && current <= savedOrder.limitPrice) ||
    (savedOrder.side === "SELL" && current >= savedOrder.limitPrice);

  if (!triggered) return;

  spotPendingFillRef.current = savedOrder;
  spotAutomaticSnapshotRef.current = snapshot.requestedAt;

  setPendingLimitOrder(null);

  if (savedOrder.side === "BUY") {
    buyCoin(
      "LIMIT",
      savedOrder.coin,
      savedOrder.amount,
      current,
      true,
      {
        takeProfit:
          savedOrder.takeProfit ??
          spotRiskSettings[savedOrder.coin]?.takeProfit ??
          "",
        stopLoss:
          savedOrder.stopLoss ??
          spotRiskSettings[savedOrder.coin]?.stopLoss ??
          "",
      }
    );

    return;
  }

  const ownedQuantity = positions[savedOrder.coin];
  const quantity = savedOrder.quantity ?? ownedQuantity;

  if (
    !isPositiveOrderNumber(quantity) ||
    !isPositiveOrderNumber(ownedQuantity) ||
    quantity > ownedQuantity
  ) {
    setMessage(`Limit SELL could not fill: insufficient ${savedOrder.coin}.`);
    return;
  }

  closeAutomatically({
    coin: savedOrder.coin,
    quantity,
    currentPrice: current,
    reason: "MANUAL",
    exitFeeRate: spotMakerFeeRate,
  });
}, [
  prices,
  marketMode,
  pendingLimitOrder,
  positions,
  spotRiskSettings,
  balance,
  user,
  subscriptionLoaded,
  sessionLoaded,
  isPaid,
  portfolioLoaded,
]);

  return {
    closeSpotPosition,
    buyCoin,
    sellCoin,
  };
}
