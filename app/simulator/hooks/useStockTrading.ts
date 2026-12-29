"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  getStockBuyExecution,
  getStockSellExecution,
  isValidStockPrice,
  isValidStockQuantity,
  buildStockRiskSettings,
  normalizeStockRiskSettings,
  getStockProtectiveExit,
  type StockRiskSettings,
} from "../data/stockExecution";
import type { StockSymbol } from "../data/stockWatchlist";
import type { StockQuote } from "./useStockMarket";
import {
  createStockLimitOrder,
  getAvailableStockShares,
  getReservedStockCash,
  getStockLimitFill,
  getStockMarketFillPrice,
  restoreStockLimitOrders,
  type StockLimitSide,
  type StockLimitOrder,
} from "../data/stockLimitOrders";

type Props = {
  selectedStock: StockSymbol;
  stockQuotes: Partial<Record<StockSymbol, StockQuote>>;
  stockMarketOpen: boolean;
  stockMarketEndsAt: number | null;
  accountId: string | null;
  accountReady: boolean;
  balance: number;
  tradeAmount: number | "";
  orderType: "MARKET" | "LIMIT";
  takeProfit: number | "";
  stopLoss: number | "";
  requireSignIn: () => boolean;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  reservePracticeCash: (amount: number) => boolean;
  setTradeAmount: React.Dispatch<React.SetStateAction<number | "">>;
  setMessage: React.Dispatch<React.SetStateAction<string>>;
  getStockTradeContext?: () => any;
onStockClose?: (trade: {
  symbol: StockSymbol;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  tradeContext: any;
}) => {
  snapshotId: string;
  automaticReview: any;
} | null | void;
};

export type StockTrade = {
  symbol: StockSymbol;
  type: "BUY" | "SELL";
  quantity: number;
  price: number;
  entryPrice?: number;
  exitPrice?: number;
  amount: number;
  pnl?: number;
  closedAt?: string;
  tradeContext?: any;
  time: string;
  snapshotId?: string;
  automaticReview?: any;
  review?: any;
};

type StockAmounts = Partial<Record<StockSymbol, number>>;

type StockLedger = {
  positions: StockAmounts;
  averagePrices: StockAmounts;
  contexts: Partial<Record<StockSymbol, any>>;
};

export function useStockTrading({
  selectedStock,
  stockQuotes,
  stockMarketOpen,
  stockMarketEndsAt,
  accountId,
  accountReady,
  tradeAmount,
  orderType,
  takeProfit,
  stopLoss,
  requireSignIn,
  setBalance,
  reservePracticeCash,
  setTradeAmount,
  setMessage,
  getStockTradeContext,
  onStockClose,
}: Props) {
  const [stockPositions, setStockPositions] =
    useState<StockAmounts>({});

  const [stockAveragePrices, setStockAveragePrices] =
    useState<StockAmounts>({});

  const [stockHistory, setStockHistory] =
    useState<StockTrade[]>([]);

  type StockRisks =
    Partial<Record<StockSymbol, StockRiskSettings>>;

  const [stockRiskSettings, setStockRiskSettings] =
    useState<StockRisks>({});

  const riskSettingsRef = useRef<StockRisks>({});

  function commitStockRiskSettings(next: StockRisks) {
    riskSettingsRef.current = next;
    setStockRiskSettings(next);
  }

  const [stockPendingOrders, setStockPendingOrders] =
    useState<StockLimitOrder[]>([]);

  const pendingOrdersRef = useRef<StockLimitOrder[]>([]);

  function commitPendingOrders(next: StockLimitOrder[]) {
    pendingOrdersRef.current = next;
    setStockPendingOrders(next);
  }

  const ledgerRef = useRef<StockLedger>({
    positions: {},
    averagePrices: {},
    contexts: {},
  });

  const manualSubmissionRef = useRef(false);
  const previousAccountRef = useRef(accountId);

  useLayoutEffect(() => {
    if (previousAccountRef.current === accountId) return;

    previousAccountRef.current = accountId;
    resetStockTrading();
  }, [accountId]);

  function isRegularStockSessionOpen(now = Date.now()) {
    return (
      stockMarketOpen &&
      stockMarketEndsAt !== null &&
      Number.isFinite(stockMarketEndsAt) &&
      now < stockMarketEndsAt
    );
  }

  useLayoutEffect(() => {
    manualSubmissionRef.current = false;
  }, [selectedStock, tradeAmount]);

  function commitLedger(next: StockLedger) {
    ledgerRef.current = next;

    setStockPositions(next.positions);
    setStockAveragePrices(next.averagePrices);
  }

  function validateMarketAccess(price: unknown) {
    if (!requireSignIn()) return false;

    if (!accountReady) {
      setMessage("Restoring practice account...");
      return false;
    }

    if (!isRegularStockSessionOpen()) {
      setMessage("US stock market is closed.");
      return false;
    }

    if (!isValidStockPrice(price)) {
      setMessage("Waiting for a fresh IEX bid and ask.");
      return false;
    }

    return true;
  }

  function validateMarketOrder() {
    if (orderType !== "MARKET") {
      setMessage("Limit execution is not connected yet.");
      return false;
    }



    return true;
  }

  function recordStockPurchase(
    symbol: StockSymbol,
    result: NonNullable<ReturnType<typeof getStockBuyExecution>>,
    context: any,
    risk?: StockRiskSettings | null
  ) {
    const ledger = ledgerRef.current;

    commitLedger({
      positions: {
        ...ledger.positions,
        [symbol]: result.nextQuantity,
      },
      averagePrices: {
        ...ledger.averagePrices,
        [symbol]: result.nextAveragePrice,
      },
      contexts: {
        ...ledger.contexts,
        [symbol]: context,
      },
    });

    if (
      risk &&
      (risk.takeProfit !== null || risk.stopLoss !== null)
    ) {
      commitStockRiskSettings({
        ...riskSettingsRef.current,
        [symbol]: risk,
      });
    }

    setStockHistory((previous) => [
      {
        symbol,
        type: "BUY",
        quantity: result.quantity,
        price: result.price,
        amount: result.cashRequired,
        time: new Date().toLocaleTimeString(),
      },
      ...previous,
    ]);
  }

  function buyStock() {
    if (manualSubmissionRef.current) return;

    const price = getStockMarketFillPrice(
      stockQuotes[selectedStock],
      "BUY",
      isRegularStockSessionOpen()
    );

    if (
      !validateMarketAccess(price) ||
      !validateMarketOrder()
    ) return;

    const quantity = Number(tradeAmount);

    if (!isValidStockQuantity(quantity)) {
      return setMessage("Enter a positive whole number of shares.");
    }

    const ledger = ledgerRef.current;
    const ownedShares = ledger.positions[selectedStock] ?? 0;
    const averagePrice =
      ledger.averagePrices[selectedStock] ?? 0;

    const risk = buildStockRiskSettings(
      takeProfit,
      stopLoss,
      price!
    );

    if (!risk) {
      return setMessage(
        "Take profit must be above entry and stop loss below entry."
      );
    }

    const result = getStockBuyExecution({
      ownedShares,
      averagePrice,
      quantity,
      price: price!,
    });

    if (!result) {
      return setMessage("Invalid stock order.");
    }

    let context = ledger.contexts[selectedStock] ?? null;

    if (ownedShares === 0) {
      try {
        context = getStockTradeContext?.() ?? null;
      } catch {
        context = null;
      }
    }

    manualSubmissionRef.current = true;

    if (!reservePracticeCash(result.cashRequired)) {
      manualSubmissionRef.current = false;
      return setMessage("Insufficient balance.");
    }

    recordStockPurchase(selectedStock, result, context, risk);

    setMessage(
      `Bought ${quantity} ${quantity === 1 ? "share" : "shares"} of ${selectedStock}`
    );

    setTradeAmount("");
  }

  function executeStockSale(
    symbol: StockSymbol,
    price: number,
    quantity: number
  ): boolean {
    const ledger = ledgerRef.current;

    const ownedShares = ledger.positions[symbol] ?? 0;
    const averagePrice = ledger.averagePrices[symbol] ?? 0;

    if (ownedShares <= 0) {
      setMessage(`No ${symbol} position to sell.`);
      return false;
    }

    if (!isValidStockQuantity(quantity)) {
      setMessage("Enter a positive whole number of shares.");
      return false;
    }

    const availableShares = getAvailableStockShares(
      ownedShares,
      pendingOrdersRef.current,
      symbol
    );

    if (quantity > availableShares) {
      setMessage(
        `Only ${availableShares} shares of ${symbol} are available to sell.`
      );
      return false;
    }

    const result = getStockSellExecution({
      ownedShares,
      averagePrice,
      quantity,
      price,
    });

    if (!result) {
      setMessage("Invalid stock sale.");
      return false;
    }

    const tradeContext = ledger.contexts[symbol] ?? null;
    const nextContexts = { ...ledger.contexts };

    if (result.nextQuantity === 0) {
      delete nextContexts[symbol];

      const risks = { ...riskSettingsRef.current };
      delete risks[symbol];
      commitStockRiskSettings(risks);
    }

    // Update the authoritative position before recording reviews.

    commitLedger({
      positions: {
        ...ledger.positions,
        [symbol]: result.nextQuantity,
      },
      averagePrices: {
        ...ledger.averagePrices,
        [symbol]: result.nextAveragePrice,
      },
      contexts: nextContexts,
    });

    setBalance((previous) => previous + result.proceeds);

    let stockReview:
      ReturnType<NonNullable<Props["onStockClose"]>> = null;

    try {
      stockReview = onStockClose?.({
        symbol,
        quantity,
        entryPrice: averagePrice,
        exitPrice: price,
        pnl: result.pnl,
        tradeContext,
      });
    } catch (error) {
      console.error("Stock trade review failed:", error);
    }

    setStockHistory((previous) => [
      {
        symbol,
        type: "SELL",
        quantity,
        price,
        entryPrice: averagePrice,
        exitPrice: price,
        amount: result.proceeds,
        pnl: result.pnl,
        closedAt: new Date().toISOString(),
        tradeContext,
        time: new Date().toLocaleTimeString(),
        ...(stockReview ? {
          snapshotId: stockReview.snapshotId,
          automaticReview: stockReview.automaticReview,
          review: stockReview.automaticReview,
        } : {}),
      },
      ...previous,
    ]);

    setMessage(
      `Sold ${quantity} ${quantity === 1 ? "share" : "shares"} of ${symbol}`
    );

    return true;
  }

  function sellStock() {
    if (manualSubmissionRef.current) return;

    const price = getStockMarketFillPrice(
      stockQuotes[selectedStock],
      "SELL",
      isRegularStockSessionOpen()
    );

    if (
      !validateMarketAccess(price) ||
      !validateMarketOrder()
    ) return;

    const quantity = Number(tradeAmount);

    manualSubmissionRef.current = true;

    const sold = executeStockSale(
      selectedStock,
      price!,
      quantity
    );

    if (sold) {
      setTradeAmount("");
    } else {
      manualSubmissionRef.current = false;
    }
  }

  function closeStockPosition(
    stock: StockSymbol,
    _price: number
  ) {
    const price = getStockMarketFillPrice(
      stockQuotes[stock],
      "SELL",
      isRegularStockSessionOpen()
    );

    if (!validateMarketAccess(price)) return;

    const quantity =
      ledgerRef.current.positions[stock] ?? 0;

    executeStockSale(stock, price!, quantity);
  }

  function placeStockLimitOrder(
    side: StockLimitSide,
    limitPrice: number | ""
  ) {
    if (manualSubmissionRef.current) return;
    if (!requireSignIn()) return;

    if (!accountReady) {
      return setMessage("Restoring practice account...");
    }

    if (!isRegularStockSessionOpen()) {
      return setMessage("US stock market is closed.");
    }



    const quantity = Number(tradeAmount);

    const availableShares = getAvailableStockShares(
      ledgerRef.current.positions[selectedStock] ?? 0,
      pendingOrdersRef.current,
      selectedStock
    );

    if (side === "SELL" && quantity > availableShares) {
      return setMessage(
        `Only ${availableShares} shares are available to sell.`
      );
    }

    let tradeContext = null;

    if (side === "BUY") {
      try {
        tradeContext = getStockTradeContext?.() ?? null;
      } catch {
        tradeContext = null;
      }
    }

    const risk = side === "BUY"
      ? buildStockRiskSettings(
          takeProfit,
          stopLoss,
          Number(limitPrice)
        )
      : undefined;

    if (side === "BUY" && !risk) {
      return setMessage("Invalid limit price or TP/SL settings.");
    }

    const order = createStockLimitOrder({
      id: crypto.randomUUID(),
      symbol: selectedStock,
      side,
      quantity,
      limitPrice: Number(limitPrice),
      createdAt: Date.now(),
      tradeContext,
      risk: risk ?? undefined,
    });

    if (!order) {
      return setMessage("Enter valid shares and limit price.");
    }

    manualSubmissionRef.current = true;

    if (
      side === "BUY" &&
      !reservePracticeCash(order.reservedCash)
    ) {
      manualSubmissionRef.current = false;
      return setMessage("Insufficient balance.");
    }

    commitPendingOrders([
      ...pendingOrdersRef.current,
      order,
    ]);

    setTradeAmount("");

    setMessage(
      `${order.symbol} ${side.toLowerCase()} limit order placed.`
    );

    return true;
  }

  function cancelStockLimitOrder(orderId: string) {
    if (!requireSignIn()) return;

    if (!accountReady) {
      return setMessage("Restoring practice account...");
    }

    const order = pendingOrdersRef.current.find(
      (item) => item.id === orderId
    );

    if (!order) return;

    // Remove first so repeated cancellation cannot refund twice.

    commitPendingOrders(
      pendingOrdersRef.current.filter(
        (item) => item.id !== orderId
      )
    );

    if (order.side === "BUY") {
      setBalance(
        (previous) => previous + order.reservedCash
      );
    }

    setMessage("Stock limit order cancelled.");
  }

  function processStockProtectiveExits(
    quotes: Partial<Record<StockSymbol, StockQuote>>,
    now = Date.now()
  ) {
    if (
      !accountReady ||
      !accountId ||
      !isRegularStockSessionOpen(now)
    ) return;

    for (const [key, risk] of Object.entries(
      riskSettingsRef.current
    )) {
      if (!risk) continue;

      const symbol = key as StockSymbol;
      const quote = quotes[symbol];

      if (quote?.delivery !== "STREAM") continue;

      const price = getStockMarketFillPrice(
        quote,
        "SELL",
        true,
        now
      );

      if (price === null) continue;

      const reason = getStockProtectiveExit(risk, price);

      if (!reason) continue;

      const ledger = ledgerRef.current;
      const quantity = ledger.positions[symbol] ?? 0;

      const result = getStockSellExecution({
        ownedShares: quantity,
        averagePrice: ledger.averagePrices[symbol] ?? 0,
        quantity,
        price,
      });

      if (!result) continue;

      const previousOrders = pendingOrdersRef.current;

      const cancelled = previousOrders.filter(
        (order) => order.symbol === symbol
      );

      commitPendingOrders(
        previousOrders.filter(
          (order) => order.symbol !== symbol
        )
      );

      const sold = executeStockSale(
        symbol,
        price,
        quantity
      );

      if (!sold) {
        commitPendingOrders(previousOrders);
        continue;
      }

      const refund = getReservedStockCash(cancelled);

      if (refund > 0) {
        setBalance((previous) => previous + refund);
      }

      setMessage(
        `${symbol} ${reason === "TAKE_PROFIT"
          ? "take profit"
          : "stop loss"} executed at $${price}.` +
        (cancelled.length > 0
          ? " Pending orders cancelled."
          : "")
      );
    }
  }

  function processStockLimitOrders(
    quotes: Partial<Record<StockSymbol, StockQuote>>,
    now = Date.now()
  ) {
    if (
      !accountReady ||
      !accountId ||
      !isRegularStockSessionOpen(now)
    ) return;

    for (const order of [...pendingOrdersRef.current]) {
      const currentOrders = pendingOrdersRef.current;

      if (!currentOrders.some(
        (item) => item.id === order.id
      )) continue;

      const fill = getStockLimitFill(
        order,
        quotes[order.symbol],
        stockMarketOpen,
        now
      );

      if (!fill) continue;

      const remainingOrders = currentOrders.filter(
        (item) => item.id !== order.id
      );

      const ledger = ledgerRef.current;

      const ownedShares =
        ledger.positions[order.symbol] ?? 0;

      const averagePrice =
        ledger.averagePrices[order.symbol] ?? 0;

      if (order.side === "BUY") {
        const result = getStockBuyExecution({
          ownedShares,
          averagePrice,
          quantity: order.quantity,
          price: fill.price,
        });

        if (!result) continue;

        const context = ownedShares > 0
          ? ledger.contexts[order.symbol] ?? null
          : order.tradeContext ?? null;

        // Consume the pending order before settlement.

        commitPendingOrders(remainingOrders);

        // Cash was already reserved when the order was placed.

        if (fill.cashRefund > 0) {
          setBalance(
            (previous) => previous + fill.cashRefund
          );
        }

        recordStockPurchase(
          order.symbol,
          result,
          context,
          order.risk
        );

        setMessage(
          `${order.symbol} buy limit filled at $${fill.price}.`
        );
      } else {
        const availableShares = getAvailableStockShares(
          ownedShares,
          remainingOrders,
          order.symbol
        );

        if (order.quantity > availableShares) continue;

        const result = getStockSellExecution({
          ownedShares,
          averagePrice,
          quantity: order.quantity,
          price: fill.price,
        });

        if (!result) continue;

        commitPendingOrders(remainingOrders);

        const sold = executeStockSale(
          order.symbol,
          fill.price,
          order.quantity
        );

        if (!sold) {
          commitPendingOrders(currentOrders);
        }
      }
    }
  }

  function restoreStockTrading(data: {
    positions?: StockAmounts;
    averagePrices?: StockAmounts;
    history?: StockTrade[];
    pendingOrders?: unknown;
    riskSettings?: unknown;
  }) {
    commitLedger({
      positions:
        data.positions ?? ledgerRef.current.positions,
      averagePrices:
        data.averagePrices ?? ledgerRef.current.averagePrices,
      contexts: {},
    });

    const restoredRisks: StockRisks = {};

    if (
      data.riskSettings &&
      typeof data.riskSettings === "object" &&
      !Array.isArray(data.riskSettings)
    ) {
      for (const [key, value] of Object.entries(
        data.riskSettings
      )) {
        const symbol = key as StockSymbol;

        if ((ledgerRef.current.positions[symbol] ?? 0) <= 0) {
          continue;
        }

        const risk = normalizeStockRiskSettings(value);

        if (risk) restoredRisks[symbol] = risk;
      }
    }

    commitStockRiskSettings(restoredRisks);

    const restoredOrders = restoreStockLimitOrders(
      data.pendingOrders,
      ledgerRef.current.positions
    );

    if (restoredOrders === null) {
      commitPendingOrders([]);

      setMessage(
        "Saved stock orders could not be restored. Review or reset your practice account."
      );
    } else {
      commitPendingOrders(restoredOrders);
    }

    if (data.history) {
      setStockHistory(data.history);
    }

    manualSubmissionRef.current = false;
  }

  function resetStockTrading() {
    commitLedger({
      positions: {},
      averagePrices: {},
      contexts: {},
    });

    setStockHistory([]);
    commitPendingOrders([]);
    commitStockRiskSettings({});
    manualSubmissionRef.current = false;
  }

  return {
    stockPositions,
    stockAveragePrices,
    stockHistory,
    buyStock,
    sellStock,
    closeStockPosition,
    stockRiskSettings,
    processStockProtectiveExits,
    stockPendingOrders,
    stockReservedCash: getReservedStockCash(stockPendingOrders),
    getCurrentStockReservedCash: () =>
      getReservedStockCash(pendingOrdersRef.current),
    stockAvailableShares: getAvailableStockShares(
      stockPositions[selectedStock] ?? 0,
      stockPendingOrders,
      selectedStock
    ),
    placeStockLimitOrder,
    cancelStockLimitOrder,
    processStockLimitOrders,
    restoreStockTrading,
    resetStockTrading,
  };
}