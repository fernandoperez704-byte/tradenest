import {
  STOCK_WATCHLIST,
  type StockSymbol,
} from "./stockWatchlist";
import {
  isValidStockPrice,
  isValidStockQuantity,
  normalizeStockRiskSettings,
  buildStockRiskSettings,
  type StockRiskSettings,
} from "./stockExecution";

export type StockLimitSide = "BUY" | "SELL";

export type StockLimitOrder = {
  id: string;
  symbol: StockSymbol;
  side: StockLimitSide;
  quantity: number;
  limitPrice: number;
  reservedCash: number;
  createdAt: number;
  tradeContext?: any;
  risk?: StockRiskSettings;
};

type StockLimitQuote = {
  bestBid: number | null;
  bestAsk: number | null;
  timestamp: string;
  source: "ALPACA_IEX";
  delivery: "SNAPSHOT" | "STREAM" | "LAST_KNOWN";
};

export function createStockLimitOrder({
  id,
  symbol,
  side,
  quantity,
  limitPrice,
  createdAt,
  tradeContext,
  risk,
}: {
  id: string;
  symbol: StockSymbol;
  side: StockLimitSide;
  quantity: number;
  limitPrice: number;
  createdAt: number;
  tradeContext?: any;
  risk?: unknown;
}): StockLimitOrder | null {
  if (
    !id ||
    !symbol ||
    (side !== "BUY" && side !== "SELL") ||
    !isValidStockQuantity(quantity) ||
    !isValidStockPrice(limitPrice) ||
    !Number.isFinite(createdAt) ||
    createdAt <= 0
  ) return null;

  const normalizedRisk =
    risk === undefined
      ? undefined
      : normalizeStockRiskSettings(risk);

  if (risk !== undefined) {
    if (
      side !== "BUY" ||
      !normalizedRisk ||
      !buildStockRiskSettings(
        normalizedRisk.takeProfit ?? "",
        normalizedRisk.stopLoss ?? "",
        limitPrice
      )
    ) return null;
  }

  const orderValue = quantity * limitPrice;

  if (!isValidStockPrice(orderValue)) return null;

  return {
    id,
    symbol,
    side,
    quantity,
    limitPrice,
    reservedCash:
      side === "BUY" ? orderValue : 0,
    createdAt,
    tradeContext,
    ...(normalizedRisk ? { risk: normalizedRisk } : {}),
  };
}

export function restoreStockLimitOrders(
  value: unknown,
  positions: Partial<Record<StockSymbol, number>>
): StockLimitOrder[] | null {
  if (value === undefined) return [];

  if (!Array.isArray(value)) return null;

  const restored: StockLimitOrder[] = [];
  const seenIds = new Set<string>();

  for (const item of value) {
    if (!item || typeof item !== "object") return null;

    if (
      typeof item.id !== "string" ||
      seenIds.has(item.id) ||
      !STOCK_WATCHLIST.some(
        (stock) => stock.symbol === item.symbol
      )
    ) return null;

    const order = createStockLimitOrder({
      id: item.id,
      symbol: item.symbol,
      side: item.side,
      quantity: item.quantity,
      limitPrice: item.limitPrice,
      createdAt: item.createdAt,
      tradeContext: item.tradeContext,
      risk: item.risk,
    });

    if (
      !order ||
      order.reservedCash !== item.reservedCash
    ) return null;

    seenIds.add(order.id);
    restored.push(order);
  }

  if (!Number.isFinite(getReservedStockCash(restored))) {
    return null;
  }

  for (const order of restored) {
    if (order.side !== "SELL") continue;

    const ownedShares = positions[order.symbol] ?? 0;

    if (
      !Number.isSafeInteger(ownedShares) ||
      getReservedStockShares(
        restored,
        order.symbol
      ) > ownedShares
    ) return null;
  }

  return restored;
}

export function getReservedStockShares(
  orders: readonly StockLimitOrder[],
  symbol: StockSymbol
): number {
  return orders.reduce(
    (total, order) =>
      order.symbol === symbol && order.side === "SELL"
        ? total + order.quantity
        : total,
    0
  );
}

export function getAvailableStockShares(
  ownedShares: number,
  orders: readonly StockLimitOrder[],
  symbol: StockSymbol
): number {
  if (
    !Number.isSafeInteger(ownedShares) ||
    ownedShares < 0
  ) return 0;

  return Math.max(
    0,
    ownedShares - getReservedStockShares(orders, symbol)
  );
}

export function getReservedStockCash(
  orders: readonly StockLimitOrder[]
): number {
  return orders.reduce(
    (total, order) =>
      order.side === "BUY"
        ? total + order.reservedCash
        : total,
    0
  );
}

export function getStockMarketFillPrice(
  quote: StockLimitQuote | null | undefined,
  side: StockLimitSide,
  marketOpen: boolean,
  now = Date.now()
): number | null {
  if (
    !marketOpen ||
    !quote ||
    quote.source !== "ALPACA_IEX" ||
    (
      quote.delivery !== "STREAM" &&
      quote.delivery !== "SNAPSHOT"
    )
  ) return null;

  const age = now - Date.parse(quote.timestamp);

  if (
    !Number.isFinite(age) ||
    age < -2000 ||
    age > 15000
  ) return null;

  if (
    !isValidStockPrice(quote.bestBid) ||
    !isValidStockPrice(quote.bestAsk) ||
    quote.bestAsk < quote.bestBid
  ) return null;

  if (side === "BUY") return quote.bestAsk;
  if (side === "SELL") return quote.bestBid;

  return null;
}

export function getStockLimitFill(
  order: StockLimitOrder,
  quote: StockLimitQuote | null | undefined,
  marketOpen: boolean,
  now = Date.now()
) {
  if (
    !marketOpen ||
    !quote ||
    quote.source !== "ALPACA_IEX" ||
    quote.delivery !== "STREAM"
  ) return null;

  const quoteTime = Date.parse(quote.timestamp);
  const age = now - quoteTime;

  if (
    !Number.isFinite(age) ||
    age < -2000 ||
    age > 15000 ||
    quoteTime < order.createdAt
  ) return null;

  const bid = quote.bestBid;
  const ask = quote.bestAsk;

  if (
    !isValidStockPrice(bid) ||
    !isValidStockPrice(ask) ||
    ask < bid
  ) return null;

  if (
    !isValidStockQuantity(order.quantity) ||
    !isValidStockPrice(order.limitPrice)
  ) return null;

  if (order.side === "BUY") {
    if (ask > order.limitPrice) return null;

    const cashRequired = order.quantity * ask;

    if (
      !isValidStockPrice(cashRequired) ||
      !isValidStockPrice(order.reservedCash) ||
      cashRequired > order.reservedCash
    ) return null;

    return {
      price: ask,
      amount: cashRequired,
      cashRefund: order.reservedCash - cashRequired,
    };
  }

  if (order.side === "SELL") {
    if (bid < order.limitPrice) return null;

    const proceeds = order.quantity * bid;

    if (!isValidStockPrice(proceeds)) return null;

    return {
      price: bid,
      amount: proceeds,
      cashRefund: 0,
    };
  }

  return null;
}