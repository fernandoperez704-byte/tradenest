"use client";

import {
  useEffect,
  type RefObject,
  type Dispatch,
  type SetStateAction,
} from "react";

import {
  getCoinbaseFuturesLiveMarginDetails,
  getCoinbaseFuturesLiquidationPrice,
  type CoinbaseFuturesMarginRates,
} from "../data/coinbaseFutures";

import {
  calculateCoinbaseFuturesMarginAllocation,
} from "../data/coinbaseFuturesMarginAllocation";

import type {
  AssetSymbol,
  FuturesCloseReason,
} from "../types/simulator";

type CoinbaseFuturesRiskManagementOptions = {
  coinbaseResetGeneration: number;
  coinbaseResetGenerationRef: RefObject<number>;
  coinbaseSettledPositionIdsRef: RefObject<Set<string>>;
  coinbaseMarginPendingPositionsRef: RefObject<Map<string, any> | null>;

  now: Date | null;
  balance: number;

  user: { id: string } | null | undefined;

  subscriptionLoaded: boolean;
  sessionLoaded: boolean;
  isPaid: boolean;
  portfolioLoaded: boolean;

  practiceCashBalanceRef: RefObject<number>;

  futuresPositions: any[];

  futuresPositionManagement: Record<
    string,
    { openedAt: string }
  >;

  coinbaseMarginSnapshot: {
    receivedAt: number;
    rates: Partial<Record<AssetSymbol, CoinbaseFuturesMarginRates>>;
    referencePrices: Partial<Record<AssetSymbol, number>>;
  } | null;

  coinbaseLiveRiskQuotes: Partial<
    Record<
      AssetSymbol,
      {
        price: number | null;
        receivedAt: number;
      }
    >
  >;

  getCoinbaseFuturesRiskQuote: (
    symbol: AssetSymbol,
    notBefore?: number
  ) => {
    price: number;
    receivedAt: number;
    source: "LIVE" | "SNAPSHOT";
  } | null;

  getFreshCoinbaseMarginRates: (
    symbol: AssetSymbol
  ) => CoinbaseFuturesMarginRates | null;

  closeFuturesPosition: (input: {
    position: any;
    exitPrice?: number;
    reason: FuturesCloseReason;
    index: number;
  }) => Promise<void>;

  reservePracticeCash: (amount: number) => boolean;

  setBalance: (
    update: number | ((previous: number) => number)
  ) => void;

  setFuturesPositions: Dispatch<SetStateAction<any[]>>;
  setMarginUsed: Dispatch<SetStateAction<number>>;
  setMessage: Dispatch<SetStateAction<string>>;
};

export function useCoinbaseFuturesRiskManagement({
  coinbaseResetGeneration,
  coinbaseResetGenerationRef,
  coinbaseSettledPositionIdsRef,
  coinbaseMarginPendingPositionsRef,
  now,
  balance,
  user,
  subscriptionLoaded,
  sessionLoaded,
  isPaid,
  portfolioLoaded,
  practiceCashBalanceRef,
  futuresPositions,
  futuresPositionManagement,
  coinbaseMarginSnapshot,
  coinbaseLiveRiskQuotes,
  getCoinbaseFuturesRiskQuote,
  getFreshCoinbaseMarginRates,
  closeFuturesPosition,
  reservePracticeCash,
  setBalance,
  setFuturesPositions,
  setMarginUsed,
  setMessage,
}: CoinbaseFuturesRiskManagementOptions) {

useEffect(() => {
  if (
    coinbaseResetGeneration !==
      coinbaseResetGenerationRef.current ||
    !now ||
    !user ||
    !subscriptionLoaded ||
    !sessionLoaded ||
    (isPaid && !portfolioLoaded) ||
    !Number.isFinite(practiceCashBalanceRef.current)
  ) {
    return;
  }

  const pending = coinbaseMarginPendingPositionsRef.current;

  if (pending) {
    const awaitingCommit = futuresPositions.some(
      (position) =>
        pending.get(position.id) === position
    );

    if (awaitingCommit) return;

    coinbaseMarginPendingPositionsRef.current = null;
  }

  const activePositions: {
    position: any;
    index: number;
    current: number;
  }[] = [];

  for (const [index, position] of futuresPositions.entries()) {
    if (
      position.marketMode !== "COINBASE_FUTURES" ||
      typeof position.id !== "string" ||
      !position.id ||
      coinbaseSettledPositionIdsRef.current.has(position.id) ||
      (position.side !== "LONG" && position.side !== "SHORT") ||
      !Number.isFinite(position.margin) ||
      position.margin < 0 ||
      !Number.isFinite(position.positionSize) ||
      position.positionSize <= 0
    ) {
      continue;
    }

    const openedAt =
      futuresPositionManagement[position.id]?.openedAt ??
      position.tradeContext?.createdAt;

    const openedTimestamp =
      typeof openedAt === "string"
        ? Date.parse(openedAt)
        : undefined;

    const riskQuote = getCoinbaseFuturesRiskQuote(
      position.coin as AssetSymbol,
      openedTimestamp
    );

    if (!riskQuote) continue;

    activePositions.push({
      position,
      index,
      current: riskQuote.price,
    });
  }

  // Phase 1: settle automatic exits using currently
  // allocated collateral, before changing margin.

  let automaticExitAttempted = false;

  for (const {
    position,
    index,
    current,
  } of activePositions) {
    const allocatedMarginRate =
      position.margin / position.positionSize;

    const liquidationPrice =
      getCoinbaseFuturesLiquidationPrice(
        position.side,
        position.entryPrice,
        allocatedMarginRate
      );

    const liquidationHit =
      liquidationPrice !== null &&
      (position.side === "LONG"
        ? current <= liquidationPrice
        : current >= liquidationPrice);

    const takeProfitHit =
      typeof position.takeProfit === "number" &&
      Number.isFinite(position.takeProfit) &&
      position.takeProfit > 0 &&
      (position.side === "LONG"
        ? current >= position.takeProfit
        : current <= position.takeProfit);

    const stopLossHit =
      typeof position.stopLoss === "number" &&
      Number.isFinite(position.stopLoss) &&
      position.stopLoss > 0 &&
      (position.side === "LONG"
        ? current <= position.stopLoss
        : current >= position.stopLoss);

    const reason: FuturesCloseReason | null =
      liquidationHit
        ? "LIQUIDATION"
        : stopLossHit
          ? "SL"
          : takeProfitHit
            ? "TP"
            : null;

    if (!reason) continue;

    automaticExitAttempted = true;

    void closeFuturesPosition({
      position,
      exitPrice: current,
      reason,
      index,
    }).catch((error) => {
      console.error(
        "US Futures automatic settlement failed:",
        error
      );
    });
  }

  // Wait for local settlement state before reallocating
  // collateral to surviving positions.

  if (automaticExitAttempted) return;

  const requirements = activePositions.flatMap(({ position }) => {
    const details = getCoinbaseFuturesLiveMarginDetails(
      getFreshCoinbaseMarginRates(position.coin as AssetSymbol),
      position.side,
      position.positionSize,
      now
    );

    return details
      ? [{ position, details }]
      : [];
  });

  // Release excess collateral before funding increases.
  // Preserve existing position order within each group.

  requirements.sort(
    (a, b) =>
      Number(a.details.marginRequired > a.position.margin) -
      Number(b.details.marginRequired > b.position.margin)
  );

  let availableBalance = practiceCashBalanceRef.current;
  let marginDifference = 0;
  let marginCallChanged = false;

  const updates = new Map<string, any>();
  const previousPositions = new Map<string, any>();

  // Phase 2: calculate allocations using one shared
  // available-balance budget for this processing pass.

  for (const { position, details } of requirements) {
    if (
      coinbaseSettledPositionIdsRef.current.has(position.id)
    ) {
      continue;
    }

    const allocation =
      calculateCoinbaseFuturesMarginAllocation({
        allocatedMargin: position.margin,
        requiredMargin: details.marginRequired,
        availableBalance,
        positionSize: position.positionSize,
      });

    if (
      !allocation ||
      allocation.effectiveLeverage === null
    ) {
      continue;
    }

    const liquidationPrice =
      getCoinbaseFuturesLiquidationPrice(
        position.side,
        position.entryPrice,
        allocation.allocatedMarginRate
      );

    const patch = {
      margin: allocation.allocatedMargin,
      requiredMargin: allocation.requiredMargin,
      marginShortfall: allocation.marginShortfall,
      marginCall: allocation.marginCall,
      leverage: allocation.effectiveLeverage,
      selectedLeverage: allocation.effectiveLeverage,
      marginSession: details.session,
      liquidationPrice,
    };

    const changed = Object.entries(patch).some(
      ([key, value]) => !Object.is(position[key], value)
    );

    if (!changed) continue;

    availableBalance = allocation.availableBalance;
    marginDifference += allocation.marginAdjustment;

    if (
      allocation.marginCall &&
      (
        !position.marginCall ||
        Math.abs(
          (position.marginShortfall ?? 0) -
          allocation.marginShortfall
        ) > 0.00000001
      )
    ) {
      marginCallChanged = true;
    }

    previousPositions.set(position.id, position);
    updates.set(position.id, patch);
  }

  if (updates.size === 0) return;

  if (!Number.isFinite(marginDifference)) return;

  if (
    marginDifference > 0 &&
    !reservePracticeCash(marginDifference)
  ) {
    return;
  }

  if (marginDifference < 0) {
    setBalance(
      (previous) => previous - marginDifference
    );
  }

  // Do not repeat this allocation against the same
  // position objects before React commits the changes.

  coinbaseMarginPendingPositionsRef.current =
    previousPositions;

  setFuturesPositions((previous) =>
    previous.map((position) => {
      const patch = updates.get(position.id);

      return patch
        ? { ...position, ...patch }
        : position;
    })
  );

  if (marginDifference !== 0) {
    setMarginUsed(
      (previous) => previous + marginDifference
    );
  }

  if (marginCallChanged) {
    setMessage(
      "US Futures margin call: insufficient available collateral."
    );
  }
}, [
  coinbaseResetGeneration,
  now,
  balance,
  coinbaseMarginSnapshot,
  coinbaseLiveRiskQuotes,
  futuresPositions,
  futuresPositionManagement,
  user,
  subscriptionLoaded,
  sessionLoaded,
  isPaid,
  portfolioLoaded,
]);
}
