import {
  buildGabyAccountSnapshot,
} from "@/lib/gaby/core/gabyAccountContext";

import {
  isGlobalFuturesSymbol,
} from "@/lib/market/globalFuturesAssets";

import type {
  GlobalFuturesPosition,
  GlobalFuturesPendingOrder,
} from "@/lib/market/globalFuturesExecution";

import type {
  useGlobalFuturesMarket,
  GlobalFuturesMarketQuote,
} from "../hooks/useGlobalFuturesMarket";

import type { AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "./stockWatchlist";
import type { StockLimitOrder } from "./stockLimitOrders";
import type { StockRiskSettings } from "./stockExecution";

type MarketMode =
  | "SPOT"
  | "STOCKS"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "GLOBAL_FUTURES";

type StockValues = Partial<Record<StockSymbol, number>>;

type PortfolioContextOptions<TSpotFacts, TManagement> = {
  positions: Record<AssetSymbol, number>;
  spotPositionFacts: TSpotFacts;

  balance: number;
  marginUsed: number;
  averagePrices: Record<AssetSymbol, number>;

  stockPositions: StockValues;
  stockAveragePrices: StockValues;

  futuresPositions: any[];
  futuresHistory: any[];

  marketMode: MarketMode;

  globalQuote: GlobalFuturesMarketQuote | null;
  globalFuturesPendingOrders: GlobalFuturesPendingOrder[];
  globalFuturesPositions: GlobalFuturesPosition[];

  globalSnapshot: ReturnType<typeof useGlobalFuturesMarket>["snapshot"];

  spotOrderSide: "BUY" | "SELL";
  orderType: "MARKET" | "LIMIT";
  tradeAmount: number | "";
  limitPrice: number | "";
  takeProfit: number | "";
  stopLoss: number | "";

  spotMaxSellCoin: AssetSymbol | null;
  selectedCoin: AssetSymbol;

  futuresPositionManagement: TManagement;
  stockPrices: StockValues;
};

export function buildGabySimulatorPortfolioContext<
  TSpotFacts,
  TManagement
>({
  positions,
  spotPositionFacts,
  balance,
  marginUsed,
  averagePrices,
  stockPositions,
  stockAveragePrices,
  futuresPositions,
  marketMode,
  globalQuote,
  globalFuturesPendingOrders,
  futuresHistory,
  spotOrderSide,
  orderType,
  tradeAmount,
  limitPrice,
  spotMaxSellCoin,
  selectedCoin,
  takeProfit,
  stopLoss,
  globalFuturesPositions,
  globalSnapshot,
  futuresPositionManagement,
  stockPrices,
}: PortfolioContextOptions<TSpotFacts, TManagement>) {
  return {
    positions,
    spotPositionFacts,

    valuationAccountSnapshot: buildGabyAccountSnapshot({
      balance,
      marginUsed,
      positions,
      averagePrices,
      stockPositions,
      stockAveragePrices,
      futuresPositions,
    }),

    globalFuturesMarketFacts:
      marketMode === "GLOBAL_FUTURES" && globalQuote
        ? {
            instrumentName: globalQuote.instrumentName,
            symbol: globalQuote.symbol,
            contractSymbol: globalQuote.contractSymbol,
            quoteCurrency: globalQuote.quoteCurrency,

            lastPrice: globalQuote.price,
            markPrice: globalQuote.markPrice,
            bestBid: globalQuote.bid,
            bestAsk: globalQuote.ask,

            quoteTimestamp: globalQuote.quoteTimestamp,
            quoteFresh:
              globalQuote.quoteTimestamp !== null &&
              Date.now() - globalQuote.quoteTimestamp <= 10000 &&
              globalQuote.quoteTimestamp - Date.now() <= 5000,

            minimumQuantity: globalQuote.minimumQuantity,
            contractSize: globalQuote.contractSize,
            tickSize: globalQuote.tickSize,
            maxLeverage: globalQuote.maxLeverage,

            makerFeeRate: globalQuote.makerFeeRate,
            takerFeeRate: globalQuote.takerFeeRate,
            maxLiquidationFeeRate: globalQuote.maxLiquidationFeeRate,

            currentFunding: globalQuote.currentFunding,
            funding8h: globalQuote.funding8h,

            practiceExecution: true,
            marginModel: "ISOLATED_POSITION",
            fundingSettlementEnabled: false,
            liquidationCommissionsEnabled: false,
          }
        : undefined,

    globalFuturesPendingOrders:
      marketMode === "GLOBAL_FUTURES"
        ? globalFuturesPendingOrders.map(order => ({
            symbol: order.symbol,
            side: order.request.side,
            limitPrice: order.limitPrice,
            quantity: order.quantity,
            leverage: order.request.leverage,
            takeProfit: order.request.takeProfit,
            stopLoss: order.request.stopLoss,
            placedAt: order.placedAt,
            status: "PENDING",
          }))
        : undefined,

    globalFuturesRecentHistory:
      marketMode === "GLOBAL_FUTURES"
        ? futuresHistory
            .filter(trade => trade.marketMode === "GLOBAL_FUTURES")
            .slice(0, 10)
            .map(trade => ({
              symbol: trade.symbol,
              side: trade.side,
              quantity: trade.quantity,
              leverage: trade.leverage,
              margin: trade.margin,
              positionSize: trade.positionSize,
              entryPrice: trade.entryPrice,
              exitPrice: trade.exitPrice,
              grossPnl: trade.grossPnl,
              netPnl: trade.netPnl,
              entryFee: trade.entryFee,
              exitFee: trade.exitFee,
              totalFees: trade.totalFees,
              closedReason: trade.closedReason,
              closedAt: trade.closedAt,
            }))
        : undefined,
    spotOrderDraft:
      marketMode === "SPOT"
        ? {
            side: spotOrderSide,
            orderType,
            amount: tradeAmount,
            limitPrice,
            sellAll: spotMaxSellCoin === selectedCoin,
            takeProfit,
            stopLoss,
          }
        : null,
    futuresPositions:
      marketMode === "GLOBAL_FUTURES"
        ? globalFuturesPositions.map(position => {
            const quote = isGlobalFuturesSymbol(position.symbol)
              ? globalSnapshot?.quotes[position.symbol]
              : undefined;

            const mark = quote?.markPrice ?? null;

            const grossUnrealizedPnl =
              mark !== null && mark > 0
                ? (mark - position.entryPrice) *
                  position.quantity *
                  (position.side === "LONG" ? 1 : -1)
                : null;

            return {
              ...position,
              currentMarkPrice: mark,
              grossUnrealizedPnl,
              quoteTimestamp: quote?.quoteTimestamp ?? null,
              quoteFresh:
                typeof quote?.quoteTimestamp === "number" &&
                Date.now() - quote.quoteTimestamp <= 10000 &&
                quote.quoteTimestamp - Date.now() <= 5000,
            };
          })
        : futuresPositions,

    futuresPositionManagement,
    stockPositions,
    stockAveragePrices,
    stockPrices,
  };
}

type StockExecutionContextOptions<TQuote> = {
  marketMode: MarketMode;
  stockMarketOpen: boolean;

  stockQuotes: Partial<Record<StockSymbol, TQuote>>;
  selectedStock: StockSymbol;

  stockPositions: StockValues;
  stockAvailableShares: number;
  stockAveragePrices: StockValues;

  stockRiskSettings: Partial<Record<StockSymbol, StockRiskSettings>>;
  stockPendingOrders: StockLimitOrder[];
};

export function buildGabyStockExecutionContext<TQuote>({
  marketMode,
  stockMarketOpen,
  stockQuotes,
  selectedStock,
  stockPositions,
  stockAvailableShares,
  stockAveragePrices,
  stockRiskSettings,
  stockPendingOrders,
}: StockExecutionContextOptions<TQuote>) {
  return marketMode === "STOCKS"
      ? {
          marketOpen: stockMarketOpen,
          quote: stockQuotes[selectedStock] ?? null,
          ownedShares: stockPositions[selectedStock] ?? 0,
          availableShares: stockAvailableShares,
          averageEntryPrice:
            stockAveragePrices[selectedStock] ?? null,
          risk: stockRiskSettings[selectedStock] ?? null,
          pendingOrders: stockPendingOrders
            .filter((order) => order.symbol === selectedStock)
            .map((order) => ({
              side: order.side,
              quantity: order.quantity,
              limitPrice: order.limitPrice,
              reservedCash: order.reservedCash,
              risk: order.risk ?? null,
            })),
        }
      : null;
}
