export function isValidStockPrice(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0;
}

export function isValidStockQuantity(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0;
}

type StockExecutionInput = {
  ownedShares: number;
  averagePrice: number;
  quantity: number;
  price: number;
};

export function getStockBuyExecution({
  ownedShares,
  averagePrice,
  quantity,
  price,
}: StockExecutionInput) {
  if (
    !Number.isSafeInteger(ownedShares) ||
    ownedShares < 0 ||
    !isValidStockQuantity(quantity) ||
    !isValidStockPrice(price) ||
    (ownedShares > 0 && !isValidStockPrice(averagePrice))
  ) return null;

  const nextQuantity = ownedShares + quantity;
  const cashRequired = quantity * price;

  if (
    !Number.isSafeInteger(nextQuantity) ||
    !isValidStockPrice(cashRequired)
  ) return null;

  const existingCost =
    ownedShares > 0
      ? ownedShares * averagePrice
      : 0;

  const nextAveragePrice =
    (existingCost + cashRequired) / nextQuantity;

  if (!isValidStockPrice(nextAveragePrice)) return null;

  return {
    quantity,
    price,
    cashRequired,
    nextQuantity,
    nextAveragePrice,
  };
}

export function getStockSellExecution({
  ownedShares,
  averagePrice,
  quantity,
  price,
}: StockExecutionInput) {
  if (
    !isValidStockQuantity(ownedShares) ||
    !isValidStockQuantity(quantity) ||
    quantity > ownedShares ||
    !isValidStockPrice(price) ||
    !isValidStockPrice(averagePrice)
  ) return null;

  const proceeds = quantity * price;
  const pnl = (price - averagePrice) * quantity;
  const nextQuantity = ownedShares - quantity;

  if (
    !isValidStockPrice(proceeds) ||
    !Number.isFinite(pnl)
  ) return null;

  return {
    quantity,
    price,
    proceeds,
    pnl,
    nextQuantity,
    nextAveragePrice:
      nextQuantity === 0 ? 0 : averagePrice,
  };
}

export type StockRiskSettings = {
  takeProfit: number | null;
  stopLoss: number | null;
};

export function normalizeStockRiskSettings(
  value: unknown
): StockRiskSettings | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const risk = value as Record<string, unknown>;

  const takeProfit = risk.takeProfit;
  const stopLoss = risk.stopLoss;

  if (
    takeProfit !== null &&
    !isValidStockPrice(takeProfit)
  ) return null;

  if (
    stopLoss !== null &&
    !isValidStockPrice(stopLoss)
  ) return null;

  if (
    takeProfit !== null &&
    stopLoss !== null &&
    stopLoss >= takeProfit
  ) return null;

  return { takeProfit, stopLoss };
}

export function buildStockRiskSettings(
  takeProfit: number | "",
  stopLoss: number | "",
  referencePrice: number
): StockRiskSettings | null {
  if (!isValidStockPrice(referencePrice)) {
    return null;
  }

  const risk = normalizeStockRiskSettings({
    takeProfit: takeProfit === "" ? null : takeProfit,
    stopLoss: stopLoss === "" ? null : stopLoss,
  });

  if (!risk) return null;

  if (
    risk.takeProfit !== null &&
    risk.takeProfit <= referencePrice
  ) return null;

  if (
    risk.stopLoss !== null &&
    risk.stopLoss >= referencePrice
  ) return null;

  return risk;
}

export function getStockProtectiveExit(
  risk: StockRiskSettings,
  bidPrice: number
): "TAKE_PROFIT" | "STOP_LOSS" | null {
  if (!isValidStockPrice(bidPrice)) return null;

  if (
    risk.stopLoss !== null &&
    bidPrice <= risk.stopLoss
  ) return "STOP_LOSS";

  if (
    risk.takeProfit !== null &&
    bidPrice >= risk.takeProfit
  ) return "TAKE_PROFIT";

  return null;
}
