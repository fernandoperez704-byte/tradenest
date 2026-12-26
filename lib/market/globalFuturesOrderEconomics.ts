import { getGlobalFuturesProductId } from "./globalFuturesAssets";

import {
  getGlobalFuturesStandardMargin,
} from "./globalFuturesMargin";

export type GlobalFuturesSide = "LONG" | "SHORT";

export type GlobalFuturesLiquidityRole = "MAKER" | "TAKER";

export type GlobalFuturesOrderMarket = {
  symbol: string;
  instrumentName: string;
  contractSymbol: string;
  markPrice: number | null;
  minimumQuantity: number | null;
  contractSize: number | null;
  maxLeverage: number | null;
  makerFeeRate: number | null;
  takerFeeRate: number | null;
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

function validFee(value: unknown): value is number {
  return nonNegative(value) && value < 1;
}

export function floorGlobalFuturesQuantity(
  quantity: number,
  step: number
): number | null {
  if (!positive(quantity) || !positive(step)) {
    return null;
  }

  const units = quantity / step;

  if (
    !Number.isFinite(units) ||
    units > Number.MAX_SAFE_INTEGER
  ) {
    return null;
  }

  const tolerance = Math.min(
    0.000001,
    Number.EPSILON * Math.abs(units) * 8
  );

  const rounded = Number(
    (Math.floor(units + tolerance) * step)
      .toPrecision(15)
  );

  return positive(rounded) ? rounded : null;
}

function quantityIsAligned(
  quantity: number,
  step: number
): boolean {
  const units = quantity / step;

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

export function getGlobalFuturesQuantityForMargin(
  marginBudget: number,
  leverage: number,
  entryPrice: number,
  markPrice: number,
  quantityStep: number
): number | null {
  if (
    !positive(marginBudget) ||
    !positive(leverage) ||
    !positive(entryPrice) ||
    !positive(markPrice) ||
    !positive(quantityStep)
  ) {
    return null;
  }

  // Use the more conservative of entry and mark price.
  const riskPrice = Math.max(entryPrice, markPrice);

  return floorGlobalFuturesQuantity(
    marginBudget * leverage / riskPrice,
    quantityStep
  );
}

export function getGlobalFuturesBreakEven(
  side: GlobalFuturesSide,
  entryPrice: number,
  quantity: number,
  entryFee: number,
  exitFeeRate: number,
  fundingPaid = 0
): number | null {
  if (
    !positive(entryPrice) ||
    !positive(quantity) ||
    !nonNegative(entryFee) ||
    !validFee(exitFeeRate) ||
    !Number.isFinite(fundingPaid)
  ) {
    return null;
  }

  const costsPerUnit =
    (entryFee + fundingPaid) / quantity;

  const breakEven = side === "LONG"
    ? (entryPrice + costsPerUnit) / (1 - exitFeeRate)
    : (entryPrice - costsPerUnit) / (1 + exitFeeRate);

  return positive(breakEven) ? breakEven : null;
}

export function getGlobalFuturesLiquidationEstimate(
  side: GlobalFuturesSide,
  entryPrice: number,
  quantity: number,
  allocatedMargin: number,
  maintenanceMarginRate: number,
  fundingPaid = 0
): number | null {
  if (
    !positive(entryPrice) ||
    !positive(quantity) ||
    !positive(allocatedMargin) ||
    !nonNegative(maintenanceMarginRate) ||
    maintenanceMarginRate >= 1 ||
    !Number.isFinite(fundingPaid)
  ) {
    return null;
  }

  // Isolated practice-position model.
  // Future funding and liquidation commissions are excluded.

  const collateralPerUnit =
    (allocatedMargin - fundingPaid) / quantity;

  const price = side === "LONG"
    ? (entryPrice - collateralPerUnit) /
      (1 - maintenanceMarginRate)
    : (entryPrice + collateralPerUnit) /
      (1 + maintenanceMarginRate);

  return positive(price) ? price : null;
}

export function calculateGlobalFuturesEntry(input: {
  market: GlobalFuturesOrderMarket;
  side: GlobalFuturesSide;
  liquidityRole: GlobalFuturesLiquidityRole;
  quantity: number;
  entryPrice: number;
  leverage: number;
  balance: number;
  existingQuantity: number;
  existingMargin: number;
}) {
  const {
    market,
    side,
    liquidityRole,
    quantity,
    entryPrice,
    leverage,
    balance,
    existingQuantity,
    existingMargin,
  } = input;

  function fail(error: string) {
    return { ok: false as const, error };
  }

  if (
    getGlobalFuturesProductId(market.symbol) !==
      market.instrumentName ||
    !positive(market.markPrice) ||
    !positive(market.minimumQuantity) ||
    !positive(market.contractSize) ||
    !positive(market.maxLeverage) ||
    !validFee(market.makerFeeRate) ||
    !validFee(market.takerFeeRate)
  ) {
    return fail("Contract specifications unavailable.");
  }

  if (
    !positive(quantity) ||
    quantity < market.minimumQuantity ||
    !quantityIsAligned(quantity, market.minimumQuantity) ||
    !positive(entryPrice) ||
    !positive(leverage) ||
    leverage < 1 ||
    !nonNegative(balance) ||
    !nonNegative(existingQuantity) ||
    !nonNegative(existingMargin)
  ) {
    return fail("Invalid order quantity or price.");
  }

  const marginDetails = getGlobalFuturesStandardMargin(
    market.symbol,
    existingQuantity + quantity,
    market.markPrice,
    market.maxLeverage
  );

  if (!marginDetails) {
    return fail("Position size or margin rules unavailable.");
  }

  if (leverage > marginDetails.maxLeverage + 0.00000001) {
    return fail("Leverage exceeds the available position limit.");
  }

  const notionalValue = quantity * entryPrice;
  const riskPrice = Math.max(entryPrice, market.markPrice);

  const allocatedMargin =
    quantity * riskPrice / leverage;

  const entryFeeRate = liquidityRole === "MAKER"
    ? market.makerFeeRate
    : market.takerFeeRate;

  const entryFee = notionalValue * entryFeeRate;

  const totalRequired = allocatedMargin + entryFee;

  if (
    !positive(notionalValue) ||
    !positive(allocatedMargin) ||
    !nonNegative(entryFee) ||
    !positive(totalRequired)
  ) {
    return fail("Invalid order economics.");
  }

  if (totalRequired > balance + 0.00000001) {
    return fail("Insufficient practice balance.");
  }

  if (
    existingMargin + allocatedMargin <
      marginDetails.initialMargin - 0.00000001
  ) {
    return fail("Insufficient combined instrument margin.");
  }

  const direction = side === "LONG" ? 1 : -1;

  const equityAtMark =
    allocatedMargin +
    (market.markPrice - entryPrice) * quantity * direction;

  const maintenanceMargin =
    market.markPrice *
    quantity *
    marginDetails.maintenanceMarginRate;

  if (equityAtMark <= maintenanceMargin) {
    return fail("Insufficient margin at the current mark price.");
  }

  return {
    ok: true as const,

    symbol: market.symbol,
    instrumentName: market.instrumentName,
    contractSymbol: market.contractSymbol,

    side,
    liquidityRole,
    quantity,
    contracts: quantity / market.contractSize,

    entryPrice,
    markPrice: market.markPrice,

    selectedLeverage: leverage,
    maxLeverage: marginDetails.maxLeverage,

    notionalValue,
    allocatedMargin,

    initialMarginRate: marginDetails.initialMarginRate,
    maintenanceMarginRate: marginDetails.maintenanceMarginRate,
    maintenanceMargin,

    entryFeeRate,
    entryFee,
    exitFeeRate: market.takerFeeRate,
    totalRequired,

    breakEvenPrice: getGlobalFuturesBreakEven(
      side,
      entryPrice,
      quantity,
      entryFee,
      market.takerFeeRate
    ),

    liquidationEstimate: getGlobalFuturesLiquidationEstimate(
      side,
      entryPrice,
      quantity,
      allocatedMargin,
      marginDetails.maintenanceMarginRate
    ),
  };
}

export function calculateGlobalFuturesExit(input: {
  side: GlobalFuturesSide;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  allocatedMargin: number;
  entryFee: number;
  exitFeeRate: number;
  fundingPaid?: number;
}) {
  const {
    side,
    quantity,
    entryPrice,
    exitPrice,
    allocatedMargin,
    entryFee,
    exitFeeRate,
    fundingPaid = 0,
  } = input;

  if (
    !positive(quantity) ||
    !positive(entryPrice) ||
    !positive(exitPrice) ||
    !positive(allocatedMargin) ||
    !nonNegative(entryFee) ||
    !validFee(exitFeeRate) ||
    !Number.isFinite(fundingPaid)
  ) {
    return null;
  }

  const direction = side === "LONG" ? 1 : -1;

  const grossPnl =
    (exitPrice - entryPrice) * quantity * direction;

  const exitNotional = exitPrice * quantity;
  const exitFee = exitNotional * exitFeeRate;

  const totalFees = entryFee + exitFee;

  const netPnl = grossPnl - totalFees - fundingPaid;

  // Entry fee was already deducted when the position opened.
  // Do not subtract it from the practice balance again.

  const cashReleased =
    allocatedMargin + grossPnl - exitFee - fundingPaid;

  if (![grossPnl, exitNotional, exitFee, totalFees,
    netPnl, cashReleased].every(Number.isFinite)) {
    return null;
  }

  return {
    grossPnl,
    exitNotional,
    entryFee,
    exitFee,
    totalFees,
    fundingPaid,
    netPnl,
    cashReleased,
  };
}