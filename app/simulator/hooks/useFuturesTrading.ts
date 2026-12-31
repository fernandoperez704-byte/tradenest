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
  FuturesCloseReason,
} from "../types/simulator";

import type {
  CoinbaseTopOfBook,
} from "./useCoinbaseFuturesTopOfBook";

import {
  COINBASE_FUTURES_PRACTICE_FEE_RATE,
  getCoinbaseFuturesEntryEconomics,
  calculateCoinbaseFuturesExitEconomics,
} from "../data/coinbaseFuturesEconomics";

import {
  COINBASE_FUTURES_PRODUCT_IDS,
  buildCoinbaseFuturesPosition,
  getCoinbaseFuturesLiveMarginDetails,
  getCoinbaseFuturesLiquidationPrice,
  type CoinbaseFuturesMarginRates,
} from "../data/coinbaseFutures";

import { reviewTrade } from "@/lib/tradeReview/reviewTrade";
import type { TradeContext } from "@/lib/tradeReview/types";

type MarketMode =
  | "SPOT"
  | "STOCKS"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "GLOBAL_FUTURES";

type FuturesPositionManagement = Record<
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
  marginHealthUpdatedAt?: number;
  marginHealthSource?: "LIVE" | "SNAPSHOT";

  marginStatus?:
    | "SAFE"
    | "CAUTION"
    | "MARGIN_CALL"
    | "LIQUIDATION_DANGER";
}
    >;

type PendingFuturesLimitOrder = {
  coin: AssetSymbol;
  amount: number;
  limitPrice: number;
  side: "LONG" | "SHORT";
  mode: "FUTURES" | "COINBASE_FUTURES";
  leverage?: number;
  contractSize?: number;
  positionSize?: number;
} | null;

type PendingCoinbaseFuturesLimitOrder = {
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
  } | null;

type CoinbaseMarginSnapshot = {
    receivedAt: number;
    rates: Partial<Record<AssetSymbol, CoinbaseFuturesMarginRates>>;
    referencePrices: Partial<Record<AssetSymbol, number>>;
  } | null;

type FuturesTradingOptions = {
  user: { id: string } | null | undefined;
  isPaid: boolean;

  marketMode: MarketMode;
  selectedCoin: AssetSymbol;
  currentPrice: number | undefined;
  prices: Partial<Record<AssetSymbol, number>>;
  history: PricePoint[];
  topOfBook: CoinbaseTopOfBook;

  startingBalance: number;
  balance: number;
  marginUsed: number;
  practiceCashBalanceRef: RefObject<number>;

  coinbaseContracts: number | "";
  offshoreLeverage: number;
  offshoreTradeAmount: number | "";
  orderType: "MARKET" | "LIMIT";
  limitPrice: number | "";
  stopLoss: number | "";
  takeProfit: number | "";

  futuresPositionManagement: FuturesPositionManagement;
  pendingFuturesLimitOrder: PendingFuturesLimitOrder;
  pendingCoinbaseFuturesLimitOrder: PendingCoinbaseFuturesLimitOrder;

  coinbaseMarginSnapshot: CoinbaseMarginSnapshot;
  coinbaseResetGeneration: number;
  coinbaseResetGenerationRef: RefObject<number>;
  coinbaseSettledPositionIdsRef: RefObject<Set<string>>;
  coinbaseMarginPendingPositionsRef: RefObject<Map<string, any> | null>;
  coinbasePendingFillRef: RefObject<PendingCoinbaseFuturesLimitOrder>;

  requireSignIn: () => boolean;
  reservePracticeCash: (amount: number) => boolean;

  getFreshCoinbaseMarginRates: (
    symbol: AssetSymbol
  ) => CoinbaseFuturesMarginRates | null;

  getCoinbaseFuturesRiskQuote: (
    symbol: AssetSymbol,
    notBefore?: number
  ) => {
    price: number;
    receivedAt: number;
    source: "LIVE" | "SNAPSHOT";
  } | null;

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
  setMarginUsed: Dispatch<SetStateAction<number>>;
  setFuturesPositions: Dispatch<SetStateAction<any[]>>;
  setFuturesHistory: Dispatch<SetStateAction<any[]>>;

  setFuturesPositionManagement: Dispatch<
    SetStateAction<FuturesPositionManagement>
  >;

  setTradeReviews: Dispatch<SetStateAction<any[]>>;

  setPendingFuturesLimitOrder: Dispatch<
    SetStateAction<PendingFuturesLimitOrder>
  >;

  setPendingCoinbaseFuturesLimitOrder: Dispatch<
    SetStateAction<PendingCoinbaseFuturesLimitOrder>
  >;

  setSelectedCoin: Dispatch<SetStateAction<AssetSymbol>>;
  setOffshoreLeverage: Dispatch<SetStateAction<number>>;
  setOffshoreTradeAmount: Dispatch<SetStateAction<number | "">>;
  setLimitPrice: Dispatch<SetStateAction<number | "">>;
  setTakeProfit: Dispatch<SetStateAction<number | "">>;
  setStopLoss: Dispatch<SetStateAction<number | "">>;
  setMessage: Dispatch<SetStateAction<string>>;
};

export function useFuturesTrading({
  user,
  isPaid,
  marketMode,
  selectedCoin,
  currentPrice,
  prices,
  history,
  topOfBook,
  startingBalance,
  balance,
  marginUsed,
  practiceCashBalanceRef,
  coinbaseContracts,
  offshoreLeverage,
  offshoreTradeAmount,
  orderType,
  limitPrice,
  stopLoss,
  takeProfit,
  futuresPositionManagement,
  pendingFuturesLimitOrder,
  pendingCoinbaseFuturesLimitOrder,
  coinbaseMarginSnapshot,
  coinbaseResetGeneration,
  coinbaseResetGenerationRef,
  coinbaseSettledPositionIdsRef,
  coinbaseMarginPendingPositionsRef,
  coinbasePendingFillRef,
  requireSignIn,
  reservePracticeCash,
  getFreshCoinbaseMarginRates,
  getCoinbaseFuturesRiskQuote,
  buildTradeContext,
  buildTradePriceActionContext,
  setBalance,
  setMarginUsed,
  setFuturesPositions,
  setFuturesHistory,
  setFuturesPositionManagement,
  setTradeReviews,
  setPendingFuturesLimitOrder,
  setPendingCoinbaseFuturesLimitOrder,
  setSelectedCoin,
  setOffshoreLeverage,
  setOffshoreTradeAmount,
  setLimitPrice,
  setTakeProfit,
  setStopLoss,
  setMessage,
}: FuturesTradingOptions) {

async function closeFuturesPosition({
  position,
  exitPrice: requestedExitPrice,
  reason,
  index,
}: {
  position: any;
  exitPrice?: number;
  reason: FuturesCloseReason;
  index: number;
}) {
  const isUSFutures =
    position.marketMode === "COINBASE_FUTURES";

  if (
    isUSFutures &&
    coinbaseResetGeneration !==
      coinbaseResetGenerationRef.current
  ) {
    return;
  }

  if (
    isUSFutures &&
    coinbaseMarginPendingPositionsRef.current?.get(
      position.id
    ) === position
  ) {
    setMessage("US Futures collateral is updating. Please retry.");
    return;
  }

  const manualRiskQuote =
    isUSFutures && reason === "MANUAL"
      ? getCoinbaseFuturesRiskQuote(
          position.coin as AssetSymbol,
          Date.parse(
            futuresPositionManagement[position.id]?.openedAt ??
            position.tradeContext?.createdAt ??
            ""
          )
        )
      : null;

  const exitPrice =
    isUSFutures && reason === "MANUAL"
      ? manualRiskQuote?.price
      : requestedExitPrice;

  if (
    typeof exitPrice !== "number" ||
    !Number.isFinite(exitPrice) ||
    exitPrice <= 0
  ) {
    setMessage(
      isUSFutures
        ? "Waiting for a valid US Futures price."
        : "Waiting for a valid Futures exit price."
    );
    return;
  }

  const usExit =
    isUSFutures
      ? calculateCoinbaseFuturesExitEconomics({
          side: position.side,
          entryPrice: position.entryPrice,
          exitPrice,
          quantity: position.quantity,
          margin: position.margin,
          entryFee: position.entryFee ?? 0,
        })
      : null;

  if (isUSFutures && !usExit) {
    setMessage("Invalid US Futures exit data.");
    return;
  }

  if (isUSFutures) {
    if (typeof position.id !== "string" || !position.id) {
      setMessage("Invalid US Futures position ID.");
      return;
    }

    if (coinbaseSettledPositionIdsRef.current.has(position.id)) {
      return;
    }

    coinbaseSettledPositionIdsRef.current.add(position.id);
  }

  const pnl =
    usExit?.grossPnl ??
    (position.side === "LONG"
      ? (exitPrice - position.entryPrice) * position.quantity
      : (position.entryPrice - exitPrice) * position.quantity);

  const exitFeeRate =
    (position.marketMode ?? "FUTURES") === "FUTURES"
      ? 0.0004
      : COINBASE_FUTURES_PRACTICE_FEE_RATE;

  const exitFee =
    usExit?.exitFee ??
    (position.positionSize || position.margin * position.leverage) *
      exitFeeRate;

  const netPnl =
    usExit?.netPnl ??
    (reason === "LIQUIDATION"
      ? -position.margin
      : pnl - (position.entryFee || 0) - exitFee);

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
    usExit
      ? prev + usExit.cashReleased
      : reason === "LIQUIDATION"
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

  if (isUSFutures && reason === "MANUAL") {
    setMessage(
      `Closed ${position.side} ${position.coin} manually`
    );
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

  if (
    isUSFutures &&
    coinbaseResetGeneration !==
      coinbaseResetGenerationRef.current
  ) {
    return;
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
  if (marketMode === "GLOBAL_FUTURES") return;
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

if (
  marketMode === "COINBASE_FUTURES" &&
  coinbaseResetGeneration !==
    coinbaseResetGenerationRef.current
) {
  return;
}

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

const quantity =
  coinbasePosition?.quantity ??
  positionSize / executionPrice;

const usEntry =
  marketMode === "COINBASE_FUTURES"
    ? getCoinbaseFuturesEntryEconomics({
        side,
        entryPrice: executionPrice,
        quantity,
      })
    : null;

if (marketMode === "COINBASE_FUTURES" && !usEntry) {
  setMessage("Invalid US Futures entry data.");
  return;
}

const futuresFeeRate =
  marketMode === "FUTURES"
    ? orderType === "MARKET"
      ? 0.0004
      : 0.0002
    : COINBASE_FUTURES_PRACTICE_FEE_RATE;

const entryFee =
  usEntry?.entryFee ??
  positionSize * futuresFeeRate;

if (
  !Number.isFinite(practiceCashBalanceRef.current) ||
  practiceCashBalanceRef.current < actualMargin + entryFee
) {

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

const estimatedExitFee =
  usEntry?.estimatedExitFee ??
  positionSize * futuresFeeRate;

const estimatedRoundTripFees =
  usEntry?.estimatedRoundTripFees ??
  (entryFee + estimatedExitFee);

const requiredPriceMove =
  usEntry?.requiredPriceMove ??
  (quantity > 0
    ? estimatedRoundTripFees / quantity
    : 0);

const breakEvenPrice =
  usEntry?.breakEvenPrice ??
  (side === "LONG"
    ? executionPrice + requiredPriceMove
    : executionPrice - requiredPriceMove);

const requiredMovePercent =
  usEntry?.requiredMovePercent ??
  (executionPrice > 0
    ? (requiredPriceMove / executionPrice) * 100
    : 0);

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

  if (!reservePracticeCash(actualMargin + entryFee)) {
    setMessage("Not enough balance for margin plus entry fee.");
    return;
  }
  setMarginUsed((prev) => prev + actualMargin);

setFuturesPositions((prev) => [
  {
    id: positionId,
    marketMode,
    coin: orderCoin,
    side,
margin: actualMargin,
...(marketMode === "COINBASE_FUTURES"
  ? {
      requiredMargin: actualMargin,
      marginShortfall: 0,
      marginCall: false,
    }
  : {}),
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

  return {
    closeFuturesPosition,
    openFuturesPosition,
  };
}
