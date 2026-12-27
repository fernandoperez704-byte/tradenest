import {
  buildGlobalFuturesOrderPreview,
  getGlobalFuturesMaxOrder,
  getGlobalFuturesOrderPrice,
  type GlobalFuturesQuotedMarket,
} from "./globalFuturesOrderPreview";

import {
  calculateGlobalFuturesEntry,
  calculateGlobalFuturesExit,
  type GlobalFuturesSide,
  type GlobalFuturesLiquidityRole,
} from "./globalFuturesOrderEconomics";

export type GlobalFuturesPosition = {
  id: string;
  marketMode: "GLOBAL_FUTURES";

  symbol: string;
  instrumentName: string;
  contractSymbol: string;

  side: GlobalFuturesSide;
  liquidityRole: GlobalFuturesLiquidityRole;

  quantity: number;
  contracts: number;

  entryPrice: number;
  markPriceAtEntry: number;

  margin: number;
  leverage: number;
  positionSize: number;

  initialMarginRate: number;
  maintenanceMarginRate: number;

  entryFee: number;
  entryFeeRate: number;
  exitFeeRateAtEntry: number;

  breakEvenPrice: number | null;
  liquidationPrice: number | null;

  takeProfit: number | null;
  stopLoss: number | null;

  fundingPaid: number;

  balanceAtEntry: number;
  openedAt: string;
};

export type GlobalFuturesMarketRequest = {
  symbol: string;
  side: GlobalFuturesSide;
  leverage: number;
  marginBudget: number | "";
  useMax: boolean;
  limitPrice?: number;
  takeProfit: number | null;
  stopLoss: number | null;
};

export type GlobalFuturesPendingOrder = {
  id: string;
  symbol: string;
  instrumentName: string;
  contractSymbol: string;
  request: GlobalFuturesMarketRequest;
  limitPrice: number;
  quantity: number;
  quoteTimestamp: number;
  placedAt: number;
};

function fail(error: string) {
  return {
    ok: false as const,
    error,
  };
}

function positive(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

function validSide(
  side: unknown
): side is GlobalFuturesSide {
  return side === "LONG" || side === "SHORT";
}

function validTimestamp(nowMs: number) {
  return (
    positive(nowMs) &&
    Number.isFinite(new Date(nowMs).getTime())
  );
}

type GlobalFuturesEntryInput = {
  id: string;
  request: GlobalFuturesMarketRequest;
  market: GlobalFuturesQuotedMarket;
  availableBalance: number;
  existingQuantity: number;
  existingMargin: number;
  nowMs: number;
};

function prepareGlobalFuturesEntry(
  input: GlobalFuturesEntryInput,
  limitPrice?: number,
  fixedQuantity?: number
) {
  const {
    id,
    request,
    market,
    availableBalance,
    existingQuantity,
    existingMargin,
    nowMs,
  } = input;

  if (
    typeof id !== "string" ||
    !id.trim() ||
    !validSide(request.side) ||
    typeof request.useMax !== "boolean" ||
    request.symbol !== market.symbol ||
    !validTimestamp(nowMs)
  ) {
    return fail("Invalid Global Futures execution request.");
  }

  const draft = {
    market,
    side: request.side,
    orderType: limitPrice === undefined
      ? "MARKET" as const
      : "LIMIT" as const,
    limitPrice: limitPrice ?? "" as const,
    leverage: request.leverage,
    balance: availableBalance,
    existingQuantity,
    existingMargin,
    nowMs,
  };

  // Recalculate immediately before execution.
  // Do not trust an earlier UI preview.

  const pricing = getGlobalFuturesOrderPrice(draft);

  if (!pricing.ok) return pricing;

  if (
    fixedQuantity !== undefined &&
    (limitPrice === undefined || pricing.resting)
  ) {
    return fail("Limit order is not executable.");
  }

  const preview = fixedQuantity !== undefined
    ? calculateGlobalFuturesEntry({
        ...draft,
        quantity: fixedQuantity,
        entryPrice: limitPrice!,
        liquidityRole: "MAKER",
      })
    : request.useMax
      ? getGlobalFuturesMaxOrder(draft)
      : buildGlobalFuturesOrderPreview({
          ...draft,
          marginBudget: request.marginBudget,
        });

  if (!preview.ok) return preview;

  const { takeProfit, stopLoss } = request;

  if (
    takeProfit !== null &&
    (
      !positive(takeProfit) ||
      (
        request.side === "LONG"
          ? takeProfit <= preview.entryPrice
          : takeProfit >= preview.entryPrice
      )
    )
  ) {
    return fail("Invalid Take Profit for this entry price.");
  }

  if (
    stopLoss !== null &&
    (
      !positive(stopLoss) ||
      (
        request.side === "LONG"
          ? stopLoss >= preview.entryPrice
          : stopLoss <= preview.entryPrice
      )
    )
  ) {
    return fail("Invalid Stop Loss for this entry price.");
  }

  const position: GlobalFuturesPosition = {
    id,
    marketMode: "GLOBAL_FUTURES",

    symbol: preview.symbol,
    instrumentName: preview.instrumentName,
    contractSymbol: preview.contractSymbol,

    side: preview.side,
    liquidityRole: preview.liquidityRole,

    quantity: preview.quantity,
    contracts: preview.contracts,

    entryPrice: preview.entryPrice,
    markPriceAtEntry: preview.markPrice,

    margin: preview.allocatedMargin,
    leverage: preview.selectedLeverage,
    positionSize: preview.notionalValue,

    initialMarginRate: preview.initialMarginRate,
    maintenanceMarginRate:
      preview.maintenanceMarginRate,

    entryFee: preview.entryFee,
    entryFeeRate: preview.entryFeeRate,
    exitFeeRateAtEntry: preview.exitFeeRate,

    breakEvenPrice: preview.breakEvenPrice,
    liquidationPrice: preview.liquidationEstimate,

    takeProfit,
    stopLoss,

    // Funding settlement is not enabled by this module.
    fundingPaid: 0,

    balanceAtEntry: availableBalance,
    openedAt: new Date(nowMs).toISOString(),
  };

  return {
    ok: true as const,
    position,
    cashRequired: preview.totalRequired,
    resting: fixedQuantity === undefined && pricing.resting,
  };
}

export function prepareGlobalFuturesMarketEntry(
  input: GlobalFuturesEntryInput
) {
  const result = prepareGlobalFuturesEntry(input);

  if (!result.ok) return result;

  return {
    ok: true as const,
    position: result.position,
    cashRequired: result.cashRequired,
  };
}

export function prepareGlobalFuturesLimitEntry(
  input: GlobalFuturesEntryInput & { limitPrice: number }
) {
  return prepareGlobalFuturesEntry(input, input.limitPrice);
}

export function prepareGlobalFuturesLimitFill(
  input: Omit<GlobalFuturesEntryInput, "id" | "request"> & {
    order: GlobalFuturesPendingOrder;
  }
) {
  const { order, market, nowMs } = input;

  if (
    market.symbol !== order.symbol ||
    market.instrumentName !== order.instrumentName ||
    market.contractSymbol !== order.contractSymbol ||
    !positive(market.quoteTimestamp) ||
    market.quoteTimestamp <= order.quoteTimestamp
  ) {
    return null;
  }

  const pricing = getGlobalFuturesOrderPrice({
    market,
    side: order.request.side,
    orderType: "LIMIT",
    limitPrice: order.limitPrice,
    leverage: order.request.leverage,
    balance: input.availableBalance,
    existingQuantity: input.existingQuantity,
    existingMargin: input.existingMargin,
    nowMs,
  });

  if (!pricing.ok || pricing.resting) return null;

  return prepareGlobalFuturesEntry(
    {
      ...input,
      id: order.id,
      request: order.request,
    },
    order.limitPrice,
    order.quantity
  );
}

export type GlobalFuturesExitReason =
  | "MANUAL"
  | "TP"
  | "SL"
  | "LIQUIDATION";

export function getGlobalFuturesAutomaticExitReason(input: {
  position: GlobalFuturesPosition;
  market: GlobalFuturesQuotedMarket;
  nowMs: number;
}): Exclude<GlobalFuturesExitReason, "MANUAL"> | null {
  const { position, market, nowMs } = input;

  if (
    position.marketMode !== "GLOBAL_FUTURES" ||
    !validSide(position.side) ||
    position.symbol !== market.symbol ||
    position.instrumentName !== market.instrumentName ||
    position.contractSymbol !== market.contractSymbol ||
    !positive(market.markPrice) ||
    !validTimestamp(nowMs)
  ) {
    return null;
  }

  const pricing = getGlobalFuturesOrderPrice({
    market,
    side: position.side === "LONG" ? "SHORT" : "LONG",
    orderType: "MARKET",
    limitPrice: "",
    leverage: position.leverage,
    balance: 0,
    existingQuantity: 0,
    existingMargin: 0,
    nowMs,
  });

  // No automatic execution from stale or invalid quotes.
  if (!pricing.ok) return null;

  const long = position.side === "LONG";

  if (
    positive(position.liquidationPrice) &&
    (
      long
        ? market.markPrice <= position.liquidationPrice
        : market.markPrice >= position.liquidationPrice
    )
  ) {
    return "LIQUIDATION";
  }

  const exitPrice = pricing.entryPrice;

  if (
    positive(position.stopLoss) &&
    (
      long
        ? exitPrice <= position.stopLoss
        : exitPrice >= position.stopLoss
    )
  ) {
    return "SL";
  }

  if (
    positive(position.takeProfit) &&
    (
      long
        ? exitPrice >= position.takeProfit
        : exitPrice <= position.takeProfit
    )
  ) {
    return "TP";
  }

  return null;
}

export function prepareGlobalFuturesMarketExit(input: {
  position: GlobalFuturesPosition;
  market: GlobalFuturesQuotedMarket;
  nowMs: number;
}) {
  const {
    position,
    market,
    nowMs,
  } = input;

  if (
    position.marketMode !== "GLOBAL_FUTURES" ||
    !validSide(position.side) ||
    position.symbol !== market.symbol ||
    position.instrumentName !== market.instrumentName ||
    position.contractSymbol !== market.contractSymbol ||
    !validTimestamp(nowMs)
  ) {
    return fail("Invalid Global Futures exit request.");
  }

  // Closing a long sells at the bid.
  // Closing a short buys at the ask.

  const closingSide: GlobalFuturesSide =
    position.side === "LONG" ? "SHORT" : "LONG";

  const pricing = getGlobalFuturesOrderPrice({
    market,
    side: closingSide,
    orderType: "MARKET",
    limitPrice: "",
    leverage: position.leverage,
    balance: 0,
    existingQuantity: 0,
    existingMargin: 0,
    nowMs,
  });

  if (!pricing.ok) {
    return pricing;
  }

  const exitFeeRate = market.takerFeeRate;

  if (
    typeof exitFeeRate !== "number" ||
    !Number.isFinite(exitFeeRate) ||
    exitFeeRate < 0 ||
    exitFeeRate >= 1
  ) {
    return fail("Global Futures exit fee unavailable.");
  }

  const settlement = calculateGlobalFuturesExit({
    side: position.side,
    quantity: position.quantity,
    entryPrice: position.entryPrice,
    exitPrice: pricing.entryPrice,
    allocatedMargin: position.margin,
    entryFee: position.entryFee,
    exitFeeRate,
    fundingPaid: position.fundingPaid,
  });

  if (!settlement) {
    return fail("Invalid Global Futures settlement data.");
  }

  return {
    ok: true as const,

    positionId: position.id,

    exitPrice: pricing.entryPrice,
    exitFeeRate,

    closedAt: new Date(nowMs).toISOString(),

    ...settlement,
  };
}