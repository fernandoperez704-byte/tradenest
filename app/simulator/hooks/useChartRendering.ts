"use client";

import { useEffect, type RefObject } from "react";

import { getCryptoPriceFormat } from "@/lib/market/cryptoAssets";
import { calculateWilderRSISeries } from "@/lib/market/wilderRSI";

import type {
  GlobalFuturesPosition,
  GlobalFuturesPendingOrder,
} from "@/lib/market/globalFuturesExecution";

import { getCoinbaseFuturesPriceFormat } from "../data/coinbaseFutures";

import type { PricePoint, AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";
import type { StockLimitOrder } from "../data/stockLimitOrders";
import type { StockRiskSettings } from "../data/stockExecution";
import type { GabyChartHighlight } from "../types/gabyChartHighlight";

type ChartRenderingOptions = {
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  history: PricePoint[];
  selectedSymbol: AssetSymbol | StockSymbol;
  selectedCoin: AssetSymbol;
  selectedStock: StockSymbol;
  selectedTimeframe: string;
  globalPriceFormat: { precision: number; minMove: number };
  indicatorPanel: "VOLUME" | "RSI";
  mobileView: "WATCHLIST" | "TRADE" | "ORDER";

  chartRef: RefObject<HTMLDivElement | null>;
  chartInstanceRef: RefObject<any>;
  candleSeriesRef: RefObject<any>;
  volumeSeriesRef: RefObject<any>;
  rsiSeriesRef: RefObject<any>;
  ma7SeriesRef: RefObject<any>;
  ma25SeriesRef: RefObject<any>;
  ma99SeriesRef: RefObject<any>;
  initialRangeKeyRef: RefObject<string>;
  loadedHistoryRef: RefObject<{ chartKey: string } | null>;

  liquidationLinesRef: RefObject<any[]>;
  entryLinesRef: RefObject<any[]>;
  riskLinesRef: RefObject<any[]>;

  futuresPositions: any[];
  globalFuturesPositions: GlobalFuturesPosition[];
  globalFuturesPendingOrders: GlobalFuturesPendingOrder[];

  positions: Record<AssetSymbol, number>;
  averagePrices: Record<AssetSymbol, number>;
  spotRiskSettings: Partial<Record<AssetSymbol, {
    takeProfit: number | null;
    stopLoss: number | null;
  }>>;

  stockPositions: Partial<Record<StockSymbol, number>>;
  stockAveragePrices: Partial<Record<StockSymbol, number>>;
  stockRiskSettings: Partial<Record<StockSymbol, StockRiskSettings>>;
  stockPendingOrders: StockLimitOrder[];

  takeProfit: number | "";
  stopLoss: number | "";

  gabyChartHighlights: GabyChartHighlight[];
  gabyScenarioArrows: GabyChartHighlight[];
};

export function useChartRendering({
  marketMode,
  history,
  selectedSymbol,
  selectedCoin,
  selectedStock,
  selectedTimeframe,
  globalPriceFormat,
  indicatorPanel,
  mobileView,
  chartRef,
  chartInstanceRef,
  candleSeriesRef,
  volumeSeriesRef,
  rsiSeriesRef,
  ma7SeriesRef,
  ma25SeriesRef,
  ma99SeriesRef,
  initialRangeKeyRef,
  loadedHistoryRef,
  liquidationLinesRef,
  entryLinesRef,
  riskLinesRef,
  futuresPositions,
  globalFuturesPositions,
  globalFuturesPendingOrders,
  positions,
  averagePrices,
  spotRiskSettings,
  stockPositions,
  stockAveragePrices,
  stockRiskSettings,
  stockPendingOrders,
  takeProfit,
  stopLoss,
  gabyChartHighlights,
  gabyScenarioArrows,
}: ChartRenderingOptions) {
useEffect(() => {
  const rangeKey =
    `${marketMode}-${selectedSymbol}-${selectedTimeframe}`;

  const loadedHistory = loadedHistoryRef.current;

  if (
    !chartRef.current ||
    history.length === 0 ||
    loadedHistory?.chartKey !== rangeKey
  ) {
    return;
  }


const chartData = history
  .map((item) => ({
    time: Math.floor(Number(item.time) / 1000) as any,
    open: item.open,
    high: item.high,
    low: item.low,
    close: item.close,
    volume: item.volume,
  }))
  .filter((item, index, array) => {
    return index === 0 || item.time > array[index - 1].time;
  });


candleSeriesRef.current.applyOptions({
  priceFormat: {
    type: "price",
    ...(marketMode === "GLOBAL_FUTURES"
      ? globalPriceFormat
      : marketMode === "COINBASE_FUTURES"
      ? getCoinbaseFuturesPriceFormat(selectedCoin)
      : marketMode === "SPOT" || marketMode === "FUTURES"
        ? getCryptoPriceFormat(selectedCoin)
        : { precision: 2, minMove: 0.01 }),
  },
});

  candleSeriesRef.current?.setData(
    chartData.map((item) => ({
      time: item.time,
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
    }))
  );

if (
  chartData.length > 0 &&
  initialRangeKeyRef.current !== rangeKey &&
  (window.innerWidth >= 1280 || mobileView === "TRADE")
) {
  const containerWidth =
    chartRef.current?.clientWidth ?? 0;

const visibleCandles =
  containerWidth < 700 ? 70 : 160;

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    if (
      !chartInstanceRef.current ||
      loadedHistoryRef.current !== loadedHistory ||
      initialRangeKeyRef.current === rangeKey
    ) {
      return;
    }

chartInstanceRef.current
  .priceScale("right")
  .applyOptions({
    autoScale: true,
  });

    const timeScale = chartInstanceRef.current.timeScale();

    timeScale.applyOptions({
      fixLeftEdge: chartData.length >= visibleCandles,
    });

    timeScale.setVisibleLogicalRange({
      from: chartData.length - visibleCandles,
      to: chartData.length + 12,
    });

    initialRangeKeyRef.current = rangeKey;
  });
});
}

if (indicatorPanel === "VOLUME") {
  volumeSeriesRef.current?.setData(
    chartData.map((item) => ({
      time: item.time,
      value: Number.isFinite(item.volume)
        ? Math.max(0, Math.min(item.volume, 90071992547409))
        : 0,
      color:
        item.close >= item.open
          ? "rgba(34,197,94,0.55)"
          : "rgba(239,68,68,0.55)",
    }))
  );

  rsiSeriesRef.current?.setData([]);
}

if (indicatorPanel === "RSI") {
  rsiSeriesRef.current?.setData(buildRSIData(14));

  volumeSeriesRef.current?.setData([]);
}

function buildMAData(period: number) {
  return chartData
    .map((item, index, array) => {
      if (index < period - 1) return null;

      const slice = array.slice(index - period + 1, index + 1);

      const average =
        slice.reduce((sum, candle) => sum + candle.close, 0) / period;

      return {
        time: item.time,
        value: average,
      };
    })
    .filter(Boolean) as { time: any; value: number }[];
}

function buildRSIData(period = 14) {
  const values = calculateWilderRSISeries(chartData, period);

  return chartData
    .map((item, index) => {
      const value = values[index];

      return value === null
        ? null
        : { time: item.time, value };
    })
    .filter(Boolean) as { time: any; value: number }[];
}

ma7SeriesRef.current?.setData(buildMAData(7));
ma25SeriesRef.current?.setData(buildMAData(25));
ma99SeriesRef.current?.setData(buildMAData(99));

liquidationLinesRef.current.forEach((line) => {
  candleSeriesRef.current?.removePriceLine(line);
});

liquidationLinesRef.current = [];


if (
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
) {
const activePosition = futuresPositions.find((position) => {
  const positionMarketMode = position.marketMode ?? "FUTURES";

  return (
    positionMarketMode === marketMode &&
    position.coin === selectedCoin
  );
});

  if (
    activePosition &&
    activePosition.liquidationPrice != null
  ) {
    const line = candleSeriesRef.current?.createPriceLine({
      price: activePosition.liquidationPrice,
      color: "#ef4444",
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title: "LQ",
    });

    if (line) {
      liquidationLinesRef.current.push(line);
    }
  }
}

entryLinesRef.current.forEach((line) => {
  candleSeriesRef.current?.removePriceLine(line);
});

entryLinesRef.current = [];

riskLinesRef.current.forEach((line) => {
  candleSeriesRef.current?.removePriceLine(line);
});

riskLinesRef.current = [];

const activeEntryPosition =
  marketMode === "FUTURES" ||
  marketMode === "COINBASE_FUTURES"
    ? futuresPositions.find((position) => {
        const positionMarketMode = position.marketMode ?? "FUTURES";

        return (
          positionMarketMode === marketMode &&
          position.coin === selectedCoin
        );
      })
    : null;

if (
  (marketMode === "FUTURES" ||
    marketMode === "COINBASE_FUTURES") &&
  activeEntryPosition
) {
  const entryLine = candleSeriesRef.current?.createPriceLine({
    price: activeEntryPosition.entryPrice,
color: "#64748b",
lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "ET",
  });

  if (entryLine) {
    riskLinesRef.current.push(entryLine);
  }
}

if (marketMode === "SPOT" && positions[selectedCoin] > 0) {
  const entryLine = candleSeriesRef.current?.createPriceLine({
    price: averagePrices[selectedCoin],
color: "#64748b",
lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "ET",
  });

  if (entryLine) {
    riskLinesRef.current.push(entryLine);
  }
}

const selectedSpotRisk =
  spotRiskSettings[selectedCoin];

const selectedFuturesPosition =
  futuresPositions.find((position) => {
    const positionMarketMode = position.marketMode ?? "FUTURES";

    return (
      positionMarketMode === marketMode &&
      position.coin === selectedCoin
    );
  });

const hasOpenSpotPosition =
  positions[selectedCoin] > 0;

const activeTakeProfit =
  marketMode === "GLOBAL_FUTURES" || marketMode === "STOCKS"
    ? null
    : marketMode === "SPOT"
    ? hasOpenSpotPosition
      ? selectedSpotRisk?.takeProfit
      : takeProfit !== ""
      ? Number(takeProfit)
      : null
    : selectedFuturesPosition
    ? selectedFuturesPosition.takeProfit
    : takeProfit !== ""
    ? Number(takeProfit)
    : null;

const activeStopLoss =
  marketMode === "GLOBAL_FUTURES" || marketMode === "STOCKS"
    ? null
    : marketMode === "SPOT"
    ? hasOpenSpotPosition
      ? selectedSpotRisk?.stopLoss
      : stopLoss !== ""
      ? Number(stopLoss)
      : null
    : selectedFuturesPosition
    ? selectedFuturesPosition.stopLoss
    : stopLoss !== ""
    ? Number(stopLoss)
    : null;

if (activeTakeProfit != null) {
  const tpLine = candleSeriesRef.current?.createPriceLine({
    price: activeTakeProfit,
    color: "#22c55e",
    lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "TP",
  });

  if (tpLine) {
    riskLinesRef.current.push(tpLine);
  }
}

if (activeStopLoss != null) {
  const slLine = candleSeriesRef.current?.createPriceLine({
    price: activeStopLoss,
    color: "#ef4444",
    lineWidth: 2,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "SL",
  });

  if (slLine) {
    riskLinesRef.current.push(slLine);
  }
}

if (marketMode === "STOCKS") {
  function addStockLine(
    price: number | null | undefined,
    title: string,
    color: string
  ) {
    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return;
    }

    const line = candleSeriesRef.current?.createPriceLine({
      price,
      color,
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title,
    });

    if (line) {
      riskLinesRef.current.push(line);
    }
  }

  if ((stockPositions[selectedStock] ?? 0) > 0) {
    const risk = stockRiskSettings[selectedStock];

    addStockLine(
      stockAveragePrices[selectedStock],
      "ET",
      "#64748b"
    );

    addStockLine(risk?.takeProfit, "TP", "#22c55e");
    addStockLine(risk?.stopLoss, "SL", "#ef4444");
  }

  for (const order of stockPendingOrders) {
    if (order.symbol !== selectedStock) continue;

    addStockLine(
      order.limitPrice,
      order.side === "BUY" ? "LIMIT BUY" : "LIMIT SELL",
      "#f59e0b"
    );
  }
}

if (marketMode === "GLOBAL_FUTURES") {
  const addGlobalLine = (
    price: number | null,
    title: string,
    color: string
  ) => {
    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return;
    }

    const line = candleSeriesRef.current?.createPriceLine({
      price,
      color,
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title,
    });

    if (line) {
      riskLinesRef.current.push(line);
    }
  };

  for (const position of globalFuturesPositions) {
    if (position.symbol !== selectedCoin) continue;

    addGlobalLine(
      position.entryPrice,
      "ET",
      "#64748b"
    );

    addGlobalLine(
      position.liquidationPrice,
      "LQ",
      "#ef4444"
    );

    addGlobalLine(
      position.takeProfit,
      "TP",
      "#22c55e"
    );

    addGlobalLine(
      position.stopLoss,
      "SL",
      "#ef4444"
    );
  }

  for (const order of globalFuturesPendingOrders) {
    if (order.symbol !== selectedCoin) continue;

    addGlobalLine(
      order.limitPrice,
      order.request.side === "LONG"
        ? "LIMIT LONG"
        : "LIMIT SHORT",
      "#f59e0b"
    );
  }
}

}, [
  history,
  futuresPositions,
  globalFuturesPendingOrders,
  stockPositions,
  stockAveragePrices,
  stockPendingOrders,
  stockRiskSettings,
  selectedStock,
  positions,
  averagePrices,
  spotRiskSettings,
  marketMode,
  selectedCoin,
  takeProfit,
  stopLoss,
  indicatorPanel,
  mobileView,
]);

useEffect(() => {
  if (window.innerWidth < 1280 && mobileView !== "TRADE") return;
  if (!candleSeriesRef.current) return;

  candleSeriesRef.current.applyOptions({
    autoscaleInfoProvider: (original: any) => {
      const info = original();

      if (!info?.priceRange || gabyChartHighlights.length === 0) return info;

const zones = gabyChartHighlights.filter(
  (x): x is GabyChartHighlight & { low: number; high: number } =>
    "low" in x && "high" in x
);

const scenarioPrices = gabyScenarioArrows.flatMap((arrow) =>
  arrow.type === "SCENARIO_ARROW"
    ? [arrow.startPrice, arrow.targetPrice].filter(
        (price): price is number =>
          typeof price === "number" && Number.isFinite(price)
      )
    : []
);

const dynamicDrawings = gabyChartHighlights.flatMap(
  (highlight) =>
    highlight.type === "DYNAMIC"
      ? [highlight.drawing]
      : []
);

const dynamicGeometryPrices = dynamicDrawings.flatMap(
  (drawing) => {
    switch (drawing.kind) {
      case "PATH":
        return drawing.points.map(
          (point) => point.price
        );

      case "ZONE":
        return [
          drawing.start.price,
          drawing.end.price,
        ];

      case "CANDLE_HIGHLIGHT":
        return [drawing.low, drawing.high];

      case "LABEL":
      case "MARKER":
        return [drawing.point.price];

      default:
        return [];
    }
  }
);

const focusMin = Math.min(
  info.priceRange.minValue,
  ...dynamicGeometryPrices
);

const focusMax = Math.max(
  info.priceRange.maxValue,
  ...dynamicGeometryPrices
);

const dynamicReferencePrices = dynamicDrawings.flatMap(
  (drawing) => {
    switch (drawing.kind) {
      case "PRICE_ZONE":
        return (
          dynamicGeometryPrices.length === 0 ||
          (
            drawing.low <= focusMax &&
            drawing.high >= focusMin
          )
        )
          ? [drawing.low, drawing.high]
          : [];

      case "LEVEL":
        return (
          dynamicGeometryPrices.length === 0 ||
          (
            drawing.price >= focusMin &&
            drawing.price <= focusMax
          )
        )
          ? [drawing.price]
          : [];

      default:
        return [];
    }
  }
);

const allPrices = [
  ...zones.flatMap((zone) => [zone.low, zone.high]),
  ...scenarioPrices,
  ...dynamicGeometryPrices,
  ...dynamicReferencePrices,
].filter((price) => Number.isFinite(price) && price > 0);

if (allPrices.length === 0) return info;

const low = Math.min(...allPrices);
const high = Math.max(...allPrices);

      const minValue = Math.min(info.priceRange.minValue, low);
      const maxValue = Math.max(info.priceRange.maxValue, high);
      const padding = (maxValue - minValue) * 0.08;

      return {
        ...info,
        priceRange: {
          minValue: minValue - padding,
          maxValue: maxValue + padding,
        },
      };
    },
  });

  chartInstanceRef.current
    ?.priceScale("right")
    .applyOptions({ autoScale: true });
}, [gabyChartHighlights, gabyScenarioArrows, mobileView]);

}
