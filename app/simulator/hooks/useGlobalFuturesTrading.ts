"use client";

import {
  useEffect,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react";

import type { useGlobalFuturesMarket } from "./useGlobalFuturesMarket";

import { isGlobalFuturesSymbol } from "@/lib/market/globalFuturesAssets";

import {
  prepareGlobalFuturesMarketEntry,
  prepareGlobalFuturesLimitEntry,
  prepareGlobalFuturesLimitFill,
  prepareGlobalFuturesMarketExit,
  getGlobalFuturesAutomaticExitReason,
  type GlobalFuturesPendingOrder,
  type GlobalFuturesExitReason,
  type GlobalFuturesPosition,
  type GlobalFuturesMarketRequest,
} from "@/lib/market/globalFuturesExecution";

type MarketMode =
  | "SPOT"
  | "STOCKS"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "GLOBAL_FUTURES";

type GlobalSnapshot =
  ReturnType<typeof useGlobalFuturesMarket>["snapshot"];

type GlobalQuotes =
  NonNullable<GlobalSnapshot>["quotes"];

type GlobalQuote =
  GlobalQuotes[keyof GlobalQuotes];

type GlobalFuturesTradingOptions = {
  marketMode: MarketMode;
  simulatorReady: boolean;
  user: { id: string } | null | undefined;
  restoredSessionOwner: string | null;

  getGlobalQuote: () => GlobalQuote | null;
  globalSnapshot: GlobalSnapshot;
  globalFuturesPositions: GlobalFuturesPosition[];
  globalFuturesPendingOrders: GlobalFuturesPendingOrder[];
  futuresPositions: any[];

  globalFuturesExecutionBusyRef: RefObject<boolean>;
  practiceCashBalanceRef: RefObject<number>;

  requireSignIn: () => boolean;
  reservePracticeCash: (amount: number) => boolean;

  setBalance: (update: number | ((previous: number) => number)) => void;
  setMarginUsed: Dispatch<SetStateAction<number>>;
  setFuturesPositions: Dispatch<SetStateAction<any[]>>;
  setFuturesHistory: Dispatch<SetStateAction<any[]>>;

  setGlobalFuturesPendingOrders: Dispatch<
    SetStateAction<GlobalFuturesPendingOrder[]>
  >;

  setGlobalFuturesMessage: Dispatch<SetStateAction<string>>;
};

export function useGlobalFuturesTrading({
  marketMode,
  simulatorReady,
  user,
  restoredSessionOwner,
  getGlobalQuote,
  globalSnapshot,
  globalFuturesPositions,
  globalFuturesPendingOrders,
  futuresPositions,
  globalFuturesExecutionBusyRef,
  practiceCashBalanceRef,
  requireSignIn,
  reservePracticeCash,
  setBalance,
  setMarginUsed,
  setFuturesPositions,
  setFuturesHistory,
  setGlobalFuturesPendingOrders,
  setGlobalFuturesMessage,
}: GlobalFuturesTradingOptions) {

function recordGlobalFuturesEntry(position: GlobalFuturesPosition) {
  globalFuturesExecutionBusyRef.current = true;

  setMarginUsed(previous => previous + position.margin);

  setFuturesPositions(previous => [
    {
      ...position,
      coin: position.symbol,
    },
    ...previous,
  ]);
}

function openGlobalFuturesMarket(
  request: GlobalFuturesMarketRequest
) {
  const fail = (error: string) => ({
    ok: false as const,
    error,
  });

  if (
    marketMode !== "GLOBAL_FUTURES" ||
    !simulatorReady
  ) {
    return fail("Global Futures execution unavailable.");
  }

  if (!requireSignIn()) {
    return fail("Sign in required.");
  }

  if (restoredSessionOwner !== user?.id) {
    return fail("Restoring practice account...");
  }

  const globalQuote = getGlobalQuote();

  if (!globalQuote) {
    return fail("Waiting for valid market data.");
  }

  if (globalFuturesExecutionBusyRef.current) {
    return fail("Please wait for the previous transaction.");
  }

  const existing = globalFuturesPositions.filter(
    (position) => position.instrumentName === globalQuote.instrumentName
  );

  const input = {
    id: crypto.randomUUID(),
    request,
    market: globalQuote,
    availableBalance: practiceCashBalanceRef.current,
    existingQuantity: existing.reduce(
      (sum, position) => sum + position.quantity, 0
    ),
    existingMargin: existing.reduce(
      (sum, position) => sum + position.margin, 0
    ),
    nowMs: Date.now(),
  };

  const execution = request.limitPrice === undefined
    ? prepareGlobalFuturesMarketEntry(input)
    : prepareGlobalFuturesLimitEntry({
        ...input,
        limitPrice: request.limitPrice,
      });

  if (!execution.ok) return execution;

  if ("resting" in execution && execution.resting) {
    if (
      request.limitPrice === undefined ||
      globalQuote.quoteTimestamp === null
    ) {
      return fail("Invalid limit order.");
    }

    const order: GlobalFuturesPendingOrder = {
      id: input.id,
      symbol: execution.position.symbol,
      instrumentName: execution.position.instrumentName,
      contractSymbol: execution.position.contractSymbol,
      request,
      limitPrice: request.limitPrice,
      quantity: execution.position.quantity,
      quoteTimestamp: globalQuote.quoteTimestamp,
      placedAt: input.nowMs,
    };

    setGlobalFuturesPendingOrders(previous => [
      order,
      ...previous,
    ]);

    return { ok: true as const };
  }

  if (!reservePracticeCash(execution.cashRequired)) {
    return fail("Insufficient practice balance.");
  }

  recordGlobalFuturesEntry(execution.position);

  return { ok: true as const };
}

function cancelGlobalFuturesLimitOrder(orderId: string) {
  if (!requireSignIn()) {
    return { ok: false as const, error: "Sign in required." };
  }

  setGlobalFuturesPendingOrders(previous =>
    previous.filter(order => order.id !== orderId)
  );

  return { ok: true as const };
}

function closeGlobalFuturesMarket(
  positionId: string,
  reason: GlobalFuturesExitReason = "MANUAL"
) {
  const fail = (error: string) => ({
    ok: false as const,
    error,
  });

  if (
    !simulatorReady ||
    !user?.id ||
    restoredSessionOwner !== user.id
  ) {
    return fail("Global Futures execution unavailable.");
  }

  if (
    reason === "MANUAL" &&
    (
      marketMode !== "GLOBAL_FUTURES" ||
      !requireSignIn()
    )
  ) {
    return fail("Manual Global Futures exit unavailable.");
  }

  if (globalFuturesExecutionBusyRef.current) {
    return fail("Please wait for the previous transaction.");
  }

  const position = globalFuturesPositions.find(
    (item) => item.id === positionId
  );

  if (!position) {
    return fail("Position is no longer open.");
  }

  const market = isGlobalFuturesSymbol(position.symbol)
    ? globalSnapshot?.quotes[position.symbol] ?? null
    : null;

  if (!market) {
    return fail("Waiting for valid market data.");
  }

  const settlement = prepareGlobalFuturesMarketExit({
    position,
    market,
    nowMs: Date.now(),
  });

  if (!settlement.ok) return settlement;

  const nextBalance =
    practiceCashBalanceRef.current + settlement.cashReleased;

  if (!Number.isFinite(nextBalance)) {
    return fail("Invalid settlement balance.");
  }

  globalFuturesExecutionBusyRef.current = true;

  setBalance(nextBalance);

  setMarginUsed(previous =>
    Math.max(0, previous - position.margin)
  );

  setFuturesPositions(previous =>
    previous.filter(item => item.id !== positionId)
  );

  setFuturesHistory(previous => [
    {
      ...position,
      coin: position.symbol,
      exitPrice: settlement.exitPrice,
      pnl: settlement.netPnl,
      netPnl: settlement.netPnl,
      grossPnl: settlement.grossPnl,
      exitFee: settlement.exitFee,
      totalFees: settlement.totalFees,
      closedAt: settlement.closedAt,
      closedReason: reason,
      status:
        reason === "LIQUIDATION"
          ? "LIQUIDATED"
          : reason === "TP"
            ? "TAKE PROFIT"
            : reason === "SL"
              ? "STOP LOSS"
              : "MANUAL CLOSE",
      time: new Date(settlement.closedAt).toLocaleTimeString(),
    },
    ...previous,
  ]);

  if (reason !== "MANUAL") {
    const label =
      reason === "LIQUIDATION"
        ? "liquidated"
        : reason === "TP"
          ? "Take Profit reached"
          : "Stop Loss reached";

    setGlobalFuturesMessage(`${position.symbol} Global Futures: ${label}.`);
  }

  return { ok: true as const };
}

useEffect(() => {
  if (
    !simulatorReady ||
    !user?.id ||
    restoredSessionOwner !== user.id ||
    !globalSnapshot ||
    globalFuturesExecutionBusyRef.current
  ) {
    return;
  }

  const exits: {
    positionId: string;
    reason: GlobalFuturesExitReason;
  }[] = [];

  for (const position of globalFuturesPositions) {
    if (!isGlobalFuturesSymbol(position.symbol)) continue;

    const market = globalSnapshot.quotes[position.symbol];

    if (!market) continue;

    const reason = getGlobalFuturesAutomaticExitReason({
      position,
      market,
      nowMs: Date.now(),
    });

    if (reason) {
      exits.push({
        positionId: position.id,
        reason,
      });
    }
  }

  const priority: Record<GlobalFuturesExitReason, number> = {
    LIQUIDATION: 0,
    SL: 1,
    TP: 2,
    MANUAL: 3,
  };

  exits.sort(
    (a, b) => priority[a.reason] - priority[b.reason]
  );

  for (const exit of exits) {
    const result = closeGlobalFuturesMarket(
      exit.positionId,
      exit.reason
    );

    if (result.ok) return;
  }

  // Process limit entries only after existing position risk.
  if (exits.length > 0) return;

  for (const order of [...globalFuturesPendingOrders].reverse()) {
    if (!isGlobalFuturesSymbol(order.symbol)) continue;

    const market = globalSnapshot.quotes[order.symbol];

    if (!market) continue;

    const existing = globalFuturesPositions.filter(
      position => position.instrumentName === order.instrumentName
    );

    const execution = prepareGlobalFuturesLimitFill({
      order,
      market,
      availableBalance: practiceCashBalanceRef.current,
      existingQuantity: existing.reduce(
        (sum, position) => sum + position.quantity, 0
      ),
      existingMargin: existing.reduce(
        (sum, position) => sum + position.margin, 0
      ),
      nowMs: Date.now(),
    });

    if (!execution) continue;

    if (!execution.ok) {
      setGlobalFuturesPendingOrders(previous =>
        previous.filter(item => item.id !== order.id)
      );

      setGlobalFuturesMessage(
        `${order.symbol} limit order cancelled: ${execution.error}`
      );

      continue;
    }

    if (!reservePracticeCash(execution.cashRequired)) {
      setGlobalFuturesPendingOrders(previous =>
        previous.filter(item => item.id !== order.id)
      );

      setGlobalFuturesMessage(
        `${order.symbol} limit order cancelled: insufficient balance.`
      );

      continue;
    }

    recordGlobalFuturesEntry(execution.position);

    setGlobalFuturesPendingOrders(previous =>
      previous.filter(item => item.id !== order.id)
    );

    setGlobalFuturesMessage(`${order.symbol} limit order filled.`);

    break;
  }
}, [
  globalSnapshot,
  globalFuturesPendingOrders,
  futuresPositions,
  simulatorReady,
  user?.id,
  restoredSessionOwner,
]);

  return {
    recordGlobalFuturesEntry,
    openGlobalFuturesMarket,
    cancelGlobalFuturesLimitOrder,
    closeGlobalFuturesMarket,
  };
}
