import {
  calculateGlobalFuturesEntry,
  getGlobalFuturesQuantityForMargin,
  type GlobalFuturesOrderMarket,
  type GlobalFuturesSide,
} from "./globalFuturesOrderEconomics";

import {
  getGlobalFuturesStandardMargin,
} from "./globalFuturesMargin";

export type GlobalFuturesQuotedMarket =
  GlobalFuturesOrderMarket & {
    bid: number | null;
    ask: number | null;
    tickSize: number | null;
    tickSizeSteps: unknown[];
    quoteTimestamp: number | null;
  };

type OrderDraft = {
  market: GlobalFuturesQuotedMarket;
  side: GlobalFuturesSide;
  orderType: "MARKET" | "LIMIT";
  limitPrice: number | "";
  leverage: number;
  balance: number;
  existingQuantity: number;
  existingMargin: number;
  nowMs: number;
};

function positive(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0;
}

function nonNegative(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0;
}

function fail(error: string) {
  return { ok: false as const, error };
}

function priceIsAligned(
  market: GlobalFuturesQuotedMarket,
  price: number
): boolean {
  if (!positive(market.tickSize)) return false;

  let tick = market.tickSize;
  let highestThreshold = -Infinity;

  for (const item of market.tickSizeSteps ?? []) {
    if (
      typeof item !== "object" ||
      item === null
    ) {
      return false;
    }

    const step = item as Record<string, unknown>;

    if (
      !nonNegative(step.above_price) ||
      !positive(step.tick_size)
    ) {
      return false;
    }

    if (
      price >= step.above_price &&
      step.above_price >= highestThreshold
    ) {
      tick = step.tick_size;
      highestThreshold = step.above_price;
    }
  }

  const units = price / tick;

  if (
    !Number.isFinite(units) ||
    units > Number.MAX_SAFE_INTEGER
  ) {
    return false;
  }

  const tolerance = Math.min(
    0.000001,
    Math.max(
      0.00000001,
      Number.EPSILON * Math.abs(units) * 8
    )
  );

  return Math.abs(units - Math.round(units)) <= tolerance;
}

export function getGlobalFuturesOrderPrice(
  draft: OrderDraft
) {
  const { market, side, orderType, limitPrice, nowMs } =
    draft;

  if (
    (side !== "LONG" && side !== "SHORT") ||
    (orderType !== "MARKET" && orderType !== "LIMIT")
  ) {
    return fail("Invalid order type or side.");
  }

  if (
    !positive(nowMs) ||
    !positive(market.quoteTimestamp) ||
    nowMs - market.quoteTimestamp > 10000 ||
    market.quoteTimestamp - nowMs > 5000
  ) {
    return fail("Waiting for fresh Global Futures prices.");
  }

  if (
    !positive(market.bid) ||
    !positive(market.ask) ||
    market.bid > market.ask
  ) {
    return fail("Bid or ask price unavailable.");
  }

  const executablePrice = side === "LONG"
    ? market.ask
    : market.bid;

  if (orderType === "MARKET") {
    return {
      ok: true as const,
      entryPrice: executablePrice,
      liquidityRole: "TAKER" as const,
      resting: false,
    };
  }

  if (
    !positive(limitPrice) ||
    !priceIsAligned(market, limitPrice)
  ) {
    return fail("Invalid limit price for this contract.");
  }

  const marketable = side === "LONG"
    ? limitPrice >= market.ask
    : limitPrice <= market.bid;

  return {
    ok: true as const,
    entryPrice: marketable ? executablePrice : limitPrice,
    liquidityRole: marketable
      ? "TAKER" as const
      : "MAKER" as const,
    resting: !marketable,
  };
}

export function buildGlobalFuturesOrderPreview(
  draft: OrderDraft & {
    marginBudget: number | "";
  }
) {
  const pricing = getGlobalFuturesOrderPrice(draft);

  if (!pricing.ok) return pricing;

  const { market, marginBudget } = draft;

  if (
    !positive(marginBudget) ||
    !positive(market.markPrice) ||
    !positive(market.minimumQuantity)
  ) {
    return fail("Enter a valid margin amount.");
  }

  const quantity = getGlobalFuturesQuantityForMargin(
    marginBudget,
    draft.leverage,
    pricing.entryPrice,
    market.markPrice,
    market.minimumQuantity
  );

  if (quantity === null) {
    return fail("Amount is below the minimum contract quantity.");
  }

  const entry = calculateGlobalFuturesEntry({
    ...draft,
    quantity,
    entryPrice: pricing.entryPrice,
    liquidityRole: pricing.liquidityRole,
  });

  if (!entry.ok) return entry;

  return {
    ...entry,
    orderType: draft.orderType,
    resting: pricing.resting,
  };
}

export function getGlobalFuturesMaxOrder(
  draft: OrderDraft
) {
  const pricing = getGlobalFuturesOrderPrice(draft);

  if (!pricing.ok) return pricing;

  const {
    market,
    leverage,
    balance,
    existingQuantity,
    existingMargin,
  } = draft;

  if (
    !positive(market.markPrice) ||
    !positive(market.minimumQuantity) ||
    !positive(market.maxLeverage) ||
    !positive(balance) ||
    !positive(leverage) ||
    leverage < 1 ||
    !nonNegative(existingQuantity) ||
    !nonNegative(existingMargin)
  ) {
    return fail("MAX calculation unavailable.");
  }

  const feeRate = pricing.liquidityRole === "MAKER"
    ? market.makerFeeRate
    : market.takerFeeRate;

  if (!nonNegative(feeRate) || feeRate >= 1) {
    return fail("Trading fee unavailable.");
  }

  const initial = getGlobalFuturesStandardMargin(
    market.symbol,
    existingQuantity,
    market.markPrice,
    market.maxLeverage
  );

  if (!initial) {
    return fail("Margin limits unavailable.");
  }

  const riskPrice = Math.max(
    pricing.entryPrice,
    market.markPrice
  );

  const costPerUnit =
    riskPrice / leverage +
    pricing.entryPrice * feeRate;

  const availableQuantity = Math.min(
    balance / costPerUnit,
    initial.maxPositionQuantity - existingQuantity
  );

  const step = market.minimumQuantity;

  let low = 0;
  let high = Math.floor(availableQuantity / step);

  if (
    !Number.isSafeInteger(high) ||
    high < 1
  ) {
    return fail("Insufficient balance for the minimum quantity.");
  }

  // Find the largest quantity allowed by the margin tier.
  while (low < high) {
    const middle = low + Math.ceil((high - low) / 2);

    const quantity = Number(
      (middle * step).toPrecision(15)
    );

    const margin = getGlobalFuturesStandardMargin(
      market.symbol,
      existingQuantity + quantity,
      market.markPrice,
      market.maxLeverage
    );

    const direction = draft.side === "LONG" ? 1 : -1;

    const equityPerUnit =
      riskPrice / leverage +
      (market.markPrice - pricing.entryPrice) * direction;

    const supported =
      margin !== null &&
      leverage <= margin.maxLeverage + 0.00000001 &&
      equityPerUnit >
        market.markPrice * margin.maintenanceMarginRate;

    if (supported) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  if (low < 1) {
    return fail("No valid order at this leverage.");
  }

  const quantity = Number(
    (low * step).toPrecision(15)
  );

  const entry = calculateGlobalFuturesEntry({
    ...draft,
    quantity,
    entryPrice: pricing.entryPrice,
    liquidityRole: pricing.liquidityRole,
  });

  if (!entry.ok) return entry;

  return {
    ...entry,
    marginBudget: entry.allocatedMargin,
    orderType: draft.orderType,
    resting: pricing.resting,
  };
}