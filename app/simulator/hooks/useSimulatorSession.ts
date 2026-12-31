"use client";

import {
  useEffect,
  type Dispatch,
  type SetStateAction,
} from "react";

// Session persistence uses the simulator's existing state types.
// Complex position and order types are inferred from the caller.
type SessionValues = {
  balance: number;
  positions: object;
  averagePrices: object;
  stockPositions: unknown;
  stockAveragePrices: unknown;
  stockHistory: unknown;
  stockPendingOrders: unknown;
  stockRiskSettings: unknown;
  spotPositionManagement: unknown;
  spotPositionFacts: unknown;
  spotRiskSettings: unknown;
  trades: unknown;
  marginUsed: number;
  futuresPositions: unknown;
  futuresPositionManagement: unknown;
  futuresHistory: unknown;
  globalFuturesPendingOrders: unknown[];
  pendingLimitOrder: unknown;
  pendingFuturesLimitOrder: unknown;
  pendingCoinbaseFuturesLimitOrder: unknown;
  offshoreTradeAmount: number | "";
  coinbaseContracts: number | "";
  offshoreLeverage: number;
  takeProfit: number | "";
  stopLoss: number | "";
  limitPrice: number | "";
  orderType: "MARKET" | "LIMIT";
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  selectedCoin: string;
  selectedTimeframe: string;
  activeBottomTab: "POSITIONS" | "HISTORY" | "ORDERS";
};

type RestorableField = Exclude<
  keyof SessionValues,
  | "stockPositions"
  | "stockAveragePrices"
  | "stockHistory"
  | "stockPendingOrders"
  | "stockRiskSettings"
  | "globalFuturesPendingOrders"
>;

type SessionActions<T extends SessionValues> = {
  [K in RestorableField as `set${Capitalize<K>}`]:
    Dispatch<SetStateAction<T[K]>>;
} & {
  setRestoredSessionOwner: Dispatch<SetStateAction<string | null>>;
  setSessionLoaded: Dispatch<SetStateAction<boolean>>;
  setSimulatorReady: Dispatch<SetStateAction<boolean>>;
  setTradeAmount: Dispatch<SetStateAction<number | "">>;

  setGlobalFuturesPendingOrders: Dispatch<
    SetStateAction<T["globalFuturesPendingOrders"][number][]>
  >;

  restoreStockTrading: (data: {
    positions?: T["stockPositions"];
    averagePrices?: T["stockAveragePrices"];
    history?: T["stockHistory"];
    pendingOrders?: T["stockPendingOrders"];
    riskSettings?: T["stockRiskSettings"];
  }) => void;
};

type SessionOptions<T extends SessionValues> = {
  user: { id: string } | null | undefined;
  subscriptionLoaded: boolean;
  isPaid: boolean;
  portfolioLoaded: boolean;
  sessionLoaded: boolean;
  restoredSessionOwner: string | null;
  emptyPositions: T["positions"];
  isGlobalFuturesSymbol: (symbol: string) => boolean;
  values: T;
  actions: SessionActions<T>;
};

export function useSimulatorSession<T extends SessionValues>({
  user,
  subscriptionLoaded,
  isPaid,
  portfolioLoaded,
  sessionLoaded,
  restoredSessionOwner,
  emptyPositions,
  isGlobalFuturesSymbol,
  values,
  actions,
}: SessionOptions<T>) {

  type AssetSymbol = T["selectedCoin"];

  const {
    balance,
    positions,
    averagePrices,
    stockPositions,
    stockAveragePrices,
    stockHistory,
    stockPendingOrders,
    stockRiskSettings,
    spotPositionManagement,
    spotPositionFacts,
    spotRiskSettings,
    trades,
    marginUsed,
    futuresPositions,
    futuresPositionManagement,
    futuresHistory,
    globalFuturesPendingOrders,
    pendingLimitOrder,
    pendingFuturesLimitOrder,
    pendingCoinbaseFuturesLimitOrder,
    offshoreTradeAmount,
    coinbaseContracts,
    offshoreLeverage,
    takeProfit,
    stopLoss,
    limitPrice,
    orderType,
    marketMode,
    selectedCoin,
    selectedTimeframe,
    activeBottomTab,
  } = values;

  const {
    setRestoredSessionOwner,
    setSessionLoaded,
    setSimulatorReady,
    setBalance,
    setPositions,
    setAveragePrices,
    restoreStockTrading,
    setSpotPositionManagement,
    setSpotPositionFacts,
    setSpotRiskSettings,
    setTrades,
    setMarginUsed,
    setFuturesPositions,
    setFuturesPositionManagement,
    setFuturesHistory,
    setGlobalFuturesPendingOrders,
    setPendingLimitOrder,
    setPendingFuturesLimitOrder,
    setPendingCoinbaseFuturesLimitOrder,
    setTradeAmount,
    setOffshoreTradeAmount,
    setCoinbaseContracts,
    setOffshoreLeverage,
    setTakeProfit,
    setStopLoss,
    setLimitPrice,
    setOrderType,
    setMarketMode,
    setSelectedCoin,
    setSelectedTimeframe,
    setActiveBottomTab,
  } = actions;

useEffect(() => {
  if (!subscriptionLoaded) return;

if (
  !user?.id ||
  (!isPaid && process.env.NODE_ENV !== "development")
) {
  setRestoredSessionOwner(user?.id ?? null);
  setSessionLoaded(true);
  setSimulatorReady(true);
  return;
}

  if (isPaid && !portfolioLoaded) return;

  const saved = localStorage.getItem(`tradenestx-simulator-session-${user?.id}`);

  if (!saved) {
    setRestoredSessionOwner(user.id);
    setSessionLoaded(true);
    setSimulatorReady(true);
    return;
  }

  const data = JSON.parse(saved);

  if (data.balance !== undefined) setBalance(data.balance);
  if (data.positions) setPositions({ ...emptyPositions, ...data.positions });
  if (data.averagePrices) setAveragePrices({ ...emptyPositions, ...data.averagePrices });

if (
  data.stockPositions ||
  data.stockAveragePrices ||
  data.stockHistory ||
  data.stockPendingOrders ||
  data.stockRiskSettings
) {
  restoreStockTrading({
    positions: data.stockPositions,
    averagePrices: data.stockAveragePrices,
    history: data.stockHistory,
    pendingOrders: data.stockPendingOrders,
    riskSettings: data.stockRiskSettings,
  });
}

  if (data.spotPositionManagement) setSpotPositionManagement(data.spotPositionManagement);
if (data.spotPositionFacts) setSpotPositionFacts(data.spotPositionFacts);
setSpotRiskSettings(data.spotRiskSettings ?? {});
  if (data.trades) setTrades(data.trades);
  if (data.marginUsed !== undefined) setMarginUsed(data.marginUsed);
  if (data.futuresPositions) setFuturesPositions(data.futuresPositions);
  if (data.futuresPositionManagement) setFuturesPositionManagement(data.futuresPositionManagement);
  if (data.futuresHistory) setFuturesHistory(data.futuresHistory);

  setGlobalFuturesPendingOrders(
    Array.isArray(data.globalFuturesPendingOrders)
      ? data.globalFuturesPendingOrders
      : []
  );
if (data.pendingLimitOrder) setPendingLimitOrder(data.pendingLimitOrder);
if (data.pendingFuturesLimitOrder) setPendingFuturesLimitOrder(data.pendingFuturesLimitOrder);
if (data.pendingCoinbaseFuturesLimitOrder)
  setPendingCoinbaseFuturesLimitOrder(data.pendingCoinbaseFuturesLimitOrder);
setTradeAmount("");
if (data.offshoreTradeAmount !== undefined)
  setOffshoreTradeAmount(data.offshoreTradeAmount);
if (data.coinbaseContracts !== undefined) setCoinbaseContracts(data.coinbaseContracts);
if (data.offshoreLeverage) setOffshoreLeverage(data.offshoreLeverage);
  if (data.takeProfit !== undefined) setTakeProfit(data.takeProfit);
  if (data.stopLoss !== undefined) setStopLoss(data.stopLoss);
  if (data.limitPrice !== undefined) setLimitPrice(data.limitPrice);
  if (data.orderType) setOrderType(data.orderType);
  if (
    data.marketMode === "SPOT" ||
    data.marketMode === "FUTURES" ||
    data.marketMode === "COINBASE_FUTURES" ||
    data.marketMode === "STOCKS" ||
    (
      data.marketMode === "GLOBAL_FUTURES"
    )
  ) {
    const hasLegacyOffshoreExposure =
  (
    Array.isArray(data.futuresPositions) &&
    data.futuresPositions.some(
      (position: any) =>
        (position.marketMode ?? "FUTURES") === "FUTURES"
    )
  ) ||
  data.pendingFuturesLimitOrder?.mode === "FUTURES" ||
  data.pendingLimitOrder?.mode === "FUTURES";

setMarketMode(
  data.marketMode === "FUTURES" &&
  !hasLegacyOffshoreExposure
    ? "GLOBAL_FUTURES"
    : data.marketMode
);
  }
  if (
    data.marketMode === "GLOBAL_FUTURES" &&
    typeof data.selectedCoin === "string" &&
    isGlobalFuturesSymbol(data.selectedCoin)
  ) {
    setSelectedCoin(data.selectedCoin as AssetSymbol);
  }

  if (data.selectedTimeframe) setSelectedTimeframe(data.selectedTimeframe);
  if (data.activeBottomTab) setActiveBottomTab(data.activeBottomTab);

  setRestoredSessionOwner(user.id);
  setSessionLoaded(true);
  setSimulatorReady(true);
}, [subscriptionLoaded, isPaid, user?.id, portfolioLoaded]);

useEffect(() => {
  if (
    !sessionLoaded ||
    !subscriptionLoaded ||
    !user?.id ||
    restoredSessionOwner !== user.id ||
    (!isPaid && process.env.NODE_ENV !== "development")
  ) {
    return;
  }

  localStorage.setItem(
    `tradenestx-simulator-session-${user?.id}`,
JSON.stringify({
  balance,
  positions,
  averagePrices,
  stockPositions,
  stockAveragePrices,
  stockHistory,
  stockPendingOrders,
  stockRiskSettings,
spotPositionManagement,
spotPositionFacts,
spotRiskSettings,
trades,
      marginUsed,
futuresPositions,
futuresPositionManagement,
futuresHistory,
globalFuturesPendingOrders,
pendingLimitOrder,
pendingFuturesLimitOrder,
pendingCoinbaseFuturesLimitOrder,
offshoreTradeAmount,
coinbaseContracts,
offshoreLeverage,
takeProfit,
stopLoss,
limitPrice,
orderType,
marketMode,
selectedCoin,
selectedTimeframe,
activeBottomTab,
    })
  );
}, [
  balance,
  positions,
  averagePrices,
  stockPositions,
  stockAveragePrices,
  stockHistory,
  stockPendingOrders,
  stockRiskSettings,
spotPositionManagement,
spotPositionFacts,
spotRiskSettings,
trades,
  marginUsed,
futuresPositions,
futuresPositionManagement,
futuresHistory,
globalFuturesPendingOrders,
pendingLimitOrder,
pendingFuturesLimitOrder,
pendingCoinbaseFuturesLimitOrder,
offshoreTradeAmount,
coinbaseContracts,
offshoreLeverage,
takeProfit,
stopLoss,
  limitPrice,
  orderType,
marketMode,
selectedCoin,
restoredSessionOwner,
selectedTimeframe,
activeBottomTab,
sessionLoaded,
subscriptionLoaded,
isPaid,
user?.id,
]);
}
