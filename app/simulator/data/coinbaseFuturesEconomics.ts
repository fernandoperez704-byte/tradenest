export const COINBASE_FUTURES_PRACTICE_FEE_RATE = 0.001;

export type CoinbaseFuturesSide = "LONG" | "SHORT";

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

export function getCoinbaseFuturesEntryEconomics(input: {
  side: CoinbaseFuturesSide;
  entryPrice: number;
  quantity: number;
}) {
  const { side, entryPrice, quantity } = input;

  if (
    (side !== "LONG" && side !== "SHORT") ||
    !positive(entryPrice) ||
    !positive(quantity)
  ) {
    return null;
  }

  const feeRate = COINBASE_FUTURES_PRACTICE_FEE_RATE;

  const notional = entryPrice * quantity;

  const entryFee = notional * feeRate;

  const breakEvenPrice = side === "LONG"
    ? (entryPrice + entryFee / quantity) / (1 - feeRate)
    : (entryPrice - entryFee / quantity) / (1 + feeRate);

  // Estimate the exit fee at the break-even price.

  const estimatedExitFee =
    breakEvenPrice * quantity * feeRate;

  const estimatedRoundTripFees =
    entryFee + estimatedExitFee;

  const requiredPriceMove =
    Math.abs(breakEvenPrice - entryPrice);

  const requiredMovePercent =
    requiredPriceMove / entryPrice * 100;

  if (
    ![
      notional,
      entryFee,
      breakEvenPrice,
      estimatedExitFee,
      estimatedRoundTripFees,
      requiredPriceMove,
      requiredMovePercent,
    ].every(Number.isFinite)
  ) {
    return null;
  }

  return {
    notional,
    entryFee,
    estimatedExitFee,
    estimatedRoundTripFees,
    breakEvenPrice,
    requiredPriceMove,
    requiredMovePercent,
  };
}

export function calculateCoinbaseFuturesExitEconomics(input: {
  side: CoinbaseFuturesSide;
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  margin: number;
  entryFee: number;
}) {
  const {
    side,
    entryPrice,
    exitPrice,
    quantity,
    margin,
    entryFee,
  } = input;

  if (
    (side !== "LONG" && side !== "SHORT") ||
    !positive(entryPrice) ||
    !positive(exitPrice) ||
    !positive(quantity) ||
    !nonNegative(margin) ||
    !nonNegative(entryFee)
  ) {
    return null;
  }

  const direction = side === "LONG" ? 1 : -1;

  const grossPnl =
    (exitPrice - entryPrice) * quantity * direction;

  const exitNotional = exitPrice * quantity;

  const exitFee =
    exitNotional * COINBASE_FUTURES_PRACTICE_FEE_RATE;

  const totalFees = entryFee + exitFee;

  const netPnl = grossPnl - totalFees;

  // The entry fee was already paid when the trade opened.

  const cashReleased = margin + grossPnl - exitFee;

  if (
    ![
      grossPnl,
      exitNotional,
      exitFee,
      totalFees,
      netPnl,
      cashReleased,
    ].every(Number.isFinite)
  ) {
    return null;
  }

  return {
    grossPnl,
    exitNotional,
    exitFee,
    totalFees,
    netPnl,
    cashReleased,
  };
}
