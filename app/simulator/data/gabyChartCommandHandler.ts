import type {
  Dispatch,
  SetStateAction,
  RefObject,
} from "react";

import {
  validateGabyTimeframeCommand,
  validateGabyChartDestination,
} from "@/lib/gaby/core/gabyChartNavigation";

import {
  validateGabyToolbarCommand,
  type GabyChartEngine,
} from "../types/gabyChartCommand";

import type {
  AssetSymbol,
  PricePoint,
} from "../types/simulator";

import type { StockSymbol } from "./stockWatchlist";

import type {
  GabyChartHighlight,
  GabyChartDrawing,
} from "../types/gabyChartHighlight";

import type { DetectedTrendline } from "@/lib/marketTrendline";

import type { getMarketIntelligence } from "@/lib/gabyMarketIntelligence";

type GabyAnnotationKey =
  | "SUPPORT"
  | "RESISTANCE"
  | "TRENDLINE";

type DynamicDrawingState = {
    chartKey: string;
    highlights: Extract<
      GabyChartHighlight,
      { type: "DYNAMIC" }
    >[];
  };

type RemovedHighlightState = {
    chartKey: string;
    ids: string[];
  };

type GabyNavigationSession = {
    userId: string;
    marketMode: string;
    symbol: string;
    originMarketMode: string;
    originSymbol: string;
    originTimeframe: string;
    destinationTimeframe: string;
    returning: boolean;
    pendingTargets: GabyAnnotationKey[] | null;
    original: {
      annotations: GabyAnnotationKey[];
      index: number;
      count: number;
      scenarioArrows: GabyChartHighlight[];
      areaHighlights: GabyChartHighlight[];
      dynamicDrawings: DynamicDrawingState;
      removedHighlights: RemovedHighlightState;
    };
  } | null;

type MarketMode =
  | "SPOT"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "STOCKS"
  | "GLOBAL_FUTURES";

type MobileView = "WATCHLIST" | "TRADE" | "ORDER";

type Setter<T> = Dispatch<SetStateAction<T>>;

type GabyChartCommandOptions = {
  chartInstanceRef: RefObject<any>;
  clearGabyNavigationDrawings: () => void;
  currentPrice: number | undefined;
  detectedTrendline: DetectedTrendline | null;
  dynamicChartKey: string;

  gabyAnnotationCount: number;
  gabyAnnotationIndex: number;
  gabyAnnotations: GabyAnnotationKey[];

  gabyAreaHighlights: GabyChartHighlight[];
  gabyChartHighlights: GabyChartHighlight[];
  gabyDynamicDrawingState: DynamicDrawingState;

  gabyDynamicHighlights: DynamicDrawingState["highlights"];

  gabyNavigationChartReady: boolean;
  gabyNavigationSession: GabyNavigationSession;
  gabyScenarioArrows: GabyChartHighlight[];
  gabyStockDestinationRef: RefObject<StockSymbol | null>;

  getTimeframeMs: (timeframe: string) => number;
  handleDrawingToolsChange: (tools: string[]) => void;

  history: PricePoint[];
  liveTrendlineId: string;

  marketIntelligence: ReturnType<typeof getMarketIntelligence> | null;

  marketMode: MarketMode;
  mobileView: MobileView;

  removedGabyHighlightState: RemovedHighlightState;

  selectedSymbol: AssetSymbol | StockSymbol;
  selectedTimeframe: string;

  setActiveBottomTab: Setter<"POSITIONS" | "HISTORY" | "ORDERS">;
  setActiveEngines: Setter<GabyChartEngine[]>;

  setGabyAnnotationCount: Setter<number>;
  setGabyAnnotationIndex: Setter<number>;
  setGabyAnnotations: Setter<GabyAnnotationKey[]>;

  setGabyAreaHighlights: Setter<GabyChartHighlight[]>;
  setGabyDynamicDrawingState: Setter<DynamicDrawingState>;
  setGabyNavigationSession: Setter<GabyNavigationSession>;
  setGabyScenarioArrows: Setter<GabyChartHighlight[]>;

  setIndicatorPanel: Setter<"VOLUME" | "RSI">;
  setMarketMode: Setter<MarketMode>;
  setMobileView: (view: MobileView) => void;

  setPinnedGabyChartHighlights: Setter<GabyChartHighlight[]>;
  setRemovedGabyHighlightState: Setter<RemovedHighlightState>;

  setSelectedCoin: Setter<AssetSymbol>;
  setSelectedStock: Setter<StockSymbol>;
  setSelectedTimeframe: Setter<string>;
  setShowMarketMenu: Setter<boolean>;

  user: { id: string } | null | undefined;
};

export function createGabyChartCommandHandler({
  chartInstanceRef,
  clearGabyNavigationDrawings,
  currentPrice,
  detectedTrendline,
  dynamicChartKey,
  gabyAnnotationCount,
  gabyAnnotationIndex,
  gabyAnnotations,
  gabyAreaHighlights,
  gabyChartHighlights,
  gabyDynamicDrawingState,
  gabyDynamicHighlights,
  gabyNavigationChartReady,
  gabyNavigationSession,
  gabyScenarioArrows,
  gabyStockDestinationRef,
  getTimeframeMs,
  handleDrawingToolsChange,
  history,
  liveTrendlineId,
  marketIntelligence,
  marketMode,
  mobileView,
  removedGabyHighlightState,
  selectedSymbol,
  selectedTimeframe,
  setActiveBottomTab,
  setActiveEngines,
  setGabyAnnotationCount,
  setGabyAnnotationIndex,
  setGabyAnnotations,
  setGabyAreaHighlights,
  setGabyDynamicDrawingState,
  setGabyNavigationSession,
  setGabyScenarioArrows,
  setIndicatorPanel,
  setMarketMode,
  setMobileView,
  setPinnedGabyChartHighlights,
  setRemovedGabyHighlightState,
  setSelectedCoin,
  setSelectedStock,
  setSelectedTimeframe,
  setShowMarketMenu,
  user,
}: GabyChartCommandOptions): (command: any) => void {
  return (command) => {
  const action = command?.action;
  const target = command?.target;

  if (
    gabyNavigationSession &&
    !gabyNavigationChartReady &&
    action &&
    action !== "NONE" &&
    action !== "SET_TIMEFRAME" &&
    action !== "SET_CHART"
  ) {
    return;
  }

  if (action && action !== "NONE") {
    if (window.innerWidth < 1280 && mobileView !== "TRADE") {
      setMobileView("TRADE");
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (window.scrollY > 0) {
          window.scrollTo({
            top: 0,
            behavior: "smooth",
          });
        }
      });
    });
  }

  if (
    action === "SET_DRAWING_TOOL" ||
    action === "SET_ENGINES"
  ) {
    const toolbar = validateGabyToolbarCommand(command);

    if (!toolbar) return;

    if (toolbar.action === "SET_DRAWING_TOOL") {
      // Manual drawing modes are intended for desktop.
      if (toolbar.tool !== null && window.innerWidth < 1280) {
        return;
      }

      handleDrawingToolsChange(
        toolbar.tool === null ? [] : [toolbar.tool]
      );

      return;
    }

    setActiveEngines(toolbar.engines);
    return;
  }

  if (action === "SET_INDICATOR_PANEL") {
    if (
      command.panel === "VOLUME" ||
      command.panel === "RSI"
    ) {
      setIndicatorPanel(command.panel);
    }

    return;
  }

  if (action === "GO_LIVE") {
    chartInstanceRef.current?.timeScale().scrollToRealTime();
    return;
  }

  if (action === "SET_TIMEFRAME" || action === "SET_CHART") {
    const timeframeNavigation =
      action === "SET_TIMEFRAME"
        ? validateGabyTimeframeCommand(command, marketMode)
        : null;

    const navigation =
      action === "SET_CHART"
        ? validateGabyChartDestination(command)
        : timeframeNavigation
          ? {
              ...timeframeNavigation,
              marketMode,
              symbol: selectedSymbol,
            }
          : null;

    if (!navigation) return;

    const destinationChanged =
      navigation.marketMode !== marketMode ||
      navigation.symbol !== selectedSymbol ||
      navigation.timeframe !== selectedTimeframe;

    const existing =
      gabyNavigationSession &&
      gabyNavigationSession.userId === (user?.id ?? "") &&
      gabyNavigationSession.marketMode === marketMode &&
      gabyNavigationSession.symbol === selectedSymbol &&
      gabyNavigationSession.destinationTimeframe === selectedTimeframe
        ? gabyNavigationSession
        : null;

    if (
      !existing &&
      !destinationChanged &&
      navigation.targets === undefined
    ) {
      return;
    }

    const original = existing?.original ?? {
      annotations: gabyAnnotations,
      index: gabyAnnotationIndex,
      count: gabyAnnotationCount,
      scenarioArrows: gabyScenarioArrows,
      areaHighlights: gabyAreaHighlights,
      dynamicDrawings: gabyDynamicDrawingState,
      removedHighlights: removedGabyHighlightState,
    };

    const originMarketMode =
      existing?.originMarketMode ?? marketMode;

    const originSymbol =
      existing?.originSymbol ?? selectedSymbol;

    const originTimeframe =
      existing?.originTimeframe ?? selectedTimeframe;

    const returning =
      existing !== null &&
      navigation.marketMode === originMarketMode &&
      navigation.symbol === originSymbol &&
      navigation.timeframe === originTimeframe;

    if (destinationChanged) {
      clearGabyNavigationDrawings();
    }

    setGabyNavigationSession({
      userId: user?.id ?? "",
      marketMode: navigation.marketMode,
      symbol: navigation.symbol,
      originMarketMode,
      originSymbol,
      originTimeframe,
      destinationTimeframe: navigation.timeframe,
      returning,
      pendingTargets: navigation.targets ?? null,
      original,
    });

    if (navigation.marketMode !== marketMode) {
      setActiveBottomTab("POSITIONS");
      setShowMarketMenu(false);

      if (navigation.marketMode === "STOCKS") {
        gabyStockDestinationRef.current =
          navigation.symbol as StockSymbol;
      }

      setMarketMode(navigation.marketMode);
    }

    if (navigation.marketMode === "STOCKS") {
      setSelectedStock(navigation.symbol as StockSymbol);
    } else {
      setSelectedCoin(navigation.symbol as AssetSymbol);
    }

    setSelectedTimeframe(navigation.timeframe);

    return;
  }

  if (action === "PIN" && target === "DYNAMIC") {
    if (!Array.isArray(command.ids)) {
      return;
    }

    const ids = new Set<string>(command.ids);

    const selected = gabyDynamicHighlights.filter(
      (highlight) => ids.has(highlight.id)
    );

    if (selected.length === 0) return;

    setPinnedGabyChartHighlights((prev) => {
      const existingIds = new Set(
        prev
          .filter(
            (highlight) =>
              highlight.chartKey === dynamicChartKey
          )
          .map((highlight) => highlight.id)
      );

      return [
        ...prev,

        ...selected
          .filter(
            (highlight) =>
              !existingIds.has(highlight.id)
          )
          .map((highlight) => ({
            ...highlight,
            chartKey: dynamicChartKey,
          })),
      ];
    });

    setGabyDynamicDrawingState((prev) => {
      if (prev.chartKey !== dynamicChartKey) {
        return prev;
      }

      return {
        ...prev,
        highlights: prev.highlights.filter(
          (highlight) => !ids.has(highlight.id)
        ),
      };
    });

    return;
  }

  if (action === "DRAW" && target === "DYNAMIC") {
    if (
      !Array.isArray(command.drawings) ||
      command.drawings.length === 0 ||
      command.drawings.length > 30
    ) {
      return;
    }

    const newHighlights: Extract<
      GabyChartHighlight,
      { type: "DYNAMIC" }
    >[] = command.drawings.map(
      (drawing: GabyChartDrawing) => ({
        id: crypto.randomUUID(),
        type: "DYNAMIC",
        drawing,
      })
    );

    setGabyDynamicDrawingState((prev) => ({
      chartKey: dynamicChartKey,

      highlights:
        command.mode === "APPEND" &&
        prev.chartKey === dynamicChartKey
          ? [...prev.highlights, ...newHighlights].slice(-30)
          : newHighlights,
    }));

    const chart = chartInstanceRef.current;

    if (chart) {
      const timeScale = chart.timeScale();
      const visibleRange =
        timeScale.getVisibleLogicalRange();

      const plotWidth = timeScale.width();

      if (visibleRange && plotWidth > 0) {
        const drawingPoints = newHighlights.flatMap(
          ({ drawing }) => {
            switch (drawing.kind) {
              case "PATH":
                return drawing.points;

              case "ZONE":
                return [drawing.start, drawing.end];

              case "CANDLE_HIGHLIGHT":
              case "LABEL":
              case "MARKER":
                return [drawing.point];

              default:
                return [];
            }
          }
        );

        const logicalPoints: number[] = [];

        for (const point of drawingPoints) {
          const x = timeScale.timeToCoordinate(
            Math.floor(point.time / 1000) as any
          );

          if (x == null) continue;

          const logical =
            timeScale.coordinateToLogical(x);

          if (logical == null) continue;

          logicalPoints.push(
            Number(logical) + (point.futureBars ?? 0)
          );
        }

        if (
          logicalPoints.length === 0 &&
          history.length > 0
        ) {
          const time = Number(
            history[history.length - 1].time
          );

          const x = timeScale.timeToCoordinate(
            Math.floor(
              time < 100000000000
                ? time
                : time / 1000
            ) as any
          );

          if (x != null) {
            const logical =
              timeScale.coordinateToLogical(x);

            if (logical != null) {
              logicalPoints.push(Number(logical));
            }
          }
        }

        if (logicalPoints.length > 0) {
          const first = Math.min(...logicalPoints);
          const last = Math.max(...logicalPoints);

          const currentSpan =
            visibleRange.to - visibleRange.from;

          const legendWidth = Math.min(
            300,
            Math.floor(plotWidth * 0.42)
          );

          const reservedWidth = legendWidth + 40;

          const usableFraction = Math.max(
            0.15,
            (plotWidth - reservedWidth - 24) /
              plotWidth
          );

          const safeLeft =
            visibleRange.from +
            currentSpan * (24 / plotWidth);

          const safeRight =
            visibleRange.to -
            currentSpan * (reservedWidth / plotWidth);

          if (
            first < safeLeft ||
            last > safeRight
          ) {
            const span = Math.max(
              currentSpan,
              (last - first) / usableFraction
            );

            let to =
              last +
              span * (reservedWidth / plotWidth);

            let from = to - span;

            if (from < 0) {
              from = 0;

              to = Math.max(
                to,
                last /
                  Math.max(
                    0.15,
                    1 - reservedWidth / plotWidth
                  )
              );
            }

            timeScale.setVisibleLogicalRange({
              from,
              to,
            });
          }
        }
      }
    }

    return;
  }

  if (action === "REMOVE" && target === "HIGHLIGHT") {
    const ids = new Set<string>(
      Array.isArray(command.ids) ? command.ids : []
    );

    if (
      ids.size === 0 ||
      [...ids].some(
        (id) =>
          !gabyChartHighlights.some(
            (highlight) => highlight.id === id
          )
      )
    ) {
      return;
    }

    if (ids.has(liveTrendlineId)) {
      setGabyAnnotations((prev) =>
        prev.filter((item) => item !== "TRENDLINE")
      );


    }

    setGabyDynamicDrawingState((prev) =>
      prev.chartKey !== dynamicChartKey
        ? prev
        : {
            ...prev,
            highlights: prev.highlights.filter(
              (highlight) => !ids.has(highlight.id)
            ),
          }
    );

    setPinnedGabyChartHighlights((prev) =>
      prev.filter(
        (highlight) =>
          highlight.chartKey !== dynamicChartKey ||
          !ids.has(highlight.id)
      )
    );

    setGabyAreaHighlights((prev) =>
      prev.filter((highlight) => !ids.has(highlight.id))
    );

    setGabyScenarioArrows((prev) =>
      prev.filter((highlight) => !ids.has(highlight.id))
    );

    setRemovedGabyHighlightState((prev) => ({
      chartKey: dynamicChartKey,
      ids: Array.from(
        new Set([
          ...(prev.chartKey === dynamicChartKey
            ? prev.ids
            : []),
          ...ids,
        ])
      ),
    }));

    return;
  }

  if (action === "REMOVE" && target === "DYNAMIC") {
    const ids = Array.isArray(command.ids)
      ? new Set<string>(command.ids)
      : null;

    setGabyDynamicDrawingState((prev) => {
      if (prev.chartKey !== dynamicChartKey) {
        return prev;
      }

      return {
        ...prev,
        highlights: ids
          ? prev.highlights.filter(
              (highlight) => !ids.has(highlight.id)
            )
          : [],
      };
    });

    setPinnedGabyChartHighlights((prev) =>
      prev.filter((highlight) => {
        if (
          highlight.type !== "DYNAMIC" ||
          highlight.chartKey !== dynamicChartKey
        ) {
          return true;
        }

        return ids
          ? !ids.has(highlight.id)
          : false;
      })
    );

    return;
  }

  if (action === "SHOW" && target === "AREA") {
    const low = command?.low;
    const high = command?.high;

    if (
      typeof low !== "number" ||
      typeof high !== "number" ||
      !Number.isFinite(low) ||
      !Number.isFinite(high) ||
      low <= 0 ||
      high < low
    ) {
      return;
    }

    const startTime = command?.startTime;
    const endTime = command?.endTime;

    if (startTime != null || endTime != null) {
      if (
        !Number.isFinite(startTime) ||
        !Number.isFinite(endTime) ||
        startTime > endTime ||
        !history.some((c) => Number(c.time) === startTime) ||
        !history.some((c) => Number(c.time) === endTime)
      ) {
        return;
      }
    }

    setGabyAreaHighlights([
      {
        id: `gaby-area-${Date.now()}`,
        type: "AREA",
        low,
        high,
        startTime: startTime ?? undefined,
        endTime: endTime ?? undefined,
        label: command?.label,
      },
    ]);

    return;
  }

  if (action === "SCENARIO_ARROW") {
    const direction = command?.direction;

    if (direction !== "UP" && direction !== "DOWN") {
      return;
    }

    const levels =
      direction === "DOWN"
        ? marketIntelligence?.supportLevels
        : marketIntelligence?.resistanceLevels;

    if (!levels || levels.length < 2 || history.length === 0) {
      return;
    }

    const prices = levels
      .map((zone) => (zone.low + zone.high) / 2)
      .filter((price) => Number.isFinite(price));

    const priceNow = Number(currentPrice);

    if (!Number.isFinite(priceNow) || priceNow <= 0) {
      return;
    }

    const orderedPrices = [...new Set(prices)]
      .filter((price) =>
        direction === "DOWN"
          ? price < priceNow
          : price > priceNow
      )
      .sort((a, b) =>
        direction === "DOWN" ? b - a : a - b
      );

    const startPrice =
      Number.isFinite(Number(command?.startPrice)) &&
      Number(command?.startPrice) > 0
        ? Number(command.startPrice)
        : orderedPrices[0];

    const targetPrice =
      Number.isFinite(Number(command?.targetPrice)) &&
      Number(command?.targetPrice) > 0
        ? Number(command.targetPrice)
        : orderedPrices[1];

    if (startPrice == null || targetPrice == null) {
      return;
    }

    if (
      direction === "DOWN"
        ? targetPrice >= startPrice
        : targetPrice <= startPrice
    ) {
      return;
    }

    const latestCandle = history[history.length - 1];
    const startTime = Number(latestCandle.time);
    const timeframeMs = getTimeframeMs(selectedTimeframe);

    if (!Number.isFinite(startTime)) {
      return;
    }

    const endTime = startTime + timeframeMs * 5;

    setGabyAnnotations([]);

    setGabyScenarioArrows([
      {
        id: `gaby-scenario-${selectedSymbol}-${selectedTimeframe}`,
        type: "SCENARIO_ARROW",
        direction,
        startTime,
        startPrice,
        endTime,
        targetPrice,
        label:
          direction === "DOWN"
            ? "If support breaks"
            : "If resistance breaks",
      },
    ]);

    return;
  }

  const count =
    Number(command?.count) > 0
      ? Math.floor(Number(command.count))
      : 1;

const targets: GabyAnnotationKey[] =
  target === "BOTH"
    ? ["SUPPORT", "RESISTANCE"]
    : target === "SUPPORT" ||
      target === "RESISTANCE" ||
      target === "TRENDLINE"
    ? [target]
    : [];

if (action === "CLEAR") {
  setRemovedGabyHighlightState({
    chartKey: dynamicChartKey,
    ids: [],
  });

  setGabyAnnotations([]);

  setPinnedGabyChartHighlights((prev) =>
    prev.filter(
      (highlight) =>
        highlight.chartKey !== dynamicChartKey
    )
  );
  setGabyAreaHighlights([]);
  setGabyScenarioArrows([]);

  setGabyDynamicDrawingState({
    chartKey: dynamicChartKey,
    highlights: [],
  });

  return;
}

if (action === "REMOVE" && target === "AREA") {
  setGabyAreaHighlights([]);
  return;
}

if (action === "REMOVE") {
  setGabyAnnotations((prev) =>
    prev.filter((item) => !targets.includes(item))
  );



const removeIndex =
  command?.index != null
    ? Math.max(0, Number(command.index))
    : gabyAnnotationIndex;

setPinnedGabyChartHighlights((prev) =>
  prev.filter((highlight) => {
    if (highlight.chartKey !== dynamicChartKey) {
      return true;
    }

    if (target === "SUPPORT") {
      return (
        highlight.id !==
        `pinned-support-${dynamicChartKey}-${removeIndex}`
      );
    }

    if (target === "RESISTANCE") {
      return (
        highlight.id !==
        `pinned-resistance-${dynamicChartKey}-${removeIndex}`
      );
    }

    return true;
  })
);

  return;
}

if (action === "PIN") {
  const pinIndex =
    command?.index != null
      ? Math.max(0, Number(command.index))
      : gabyAnnotationIndex;

  setPinnedGabyChartHighlights((prev) => {
    const next = [...prev];

    if (target === "SUPPORT" || target === "BOTH") {
      const zone =
        marketIntelligence?.supportLevels?.[pinIndex];

      if (zone) {
        const id =
          `pinned-support-${dynamicChartKey}-${pinIndex}`;

        if (!next.some((item) => item.id === id)) {
          next.push({
            id,
            type: "SUPPORT",
            chartKey: dynamicChartKey,
            low: zone.low,
            high: zone.high,
          });
        }
      }
    }

    if (target === "RESISTANCE" || target === "BOTH") {
      const zone =
        marketIntelligence?.resistanceLevels?.[pinIndex];

      if (zone) {
        const id =
          `pinned-resistance-${dynamicChartKey}-${pinIndex}`;

        if (!next.some((item) => item.id === id)) {
          next.push({
            id,
            type: "RESISTANCE",
            chartKey: dynamicChartKey,
            low: zone.low,
            high: zone.high,
          });
        }
      }
    }

    return next;
  });

  return;
}

if (action === "SHOW" && target === "ENGINE_HIGHLIGHTS") {
  if (
    !Array.isArray(command.targets) ||
    command.targets.length < 1 ||
    command.targets.length > 3 ||
    !command.targets.every(
      (item: unknown) =>
        item === "SUPPORT" ||
        item === "RESISTANCE" ||
        item === "TRENDLINE"
    )
  ) {
    return;
  }

  const selectedTargets = Array.from(
    new Set<GabyAnnotationKey>(command.targets)
  );

  const index = command.index ?? 0;
  const selectedCount = command.count ?? 1;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    !Number.isInteger(selectedCount) ||
    selectedCount < 1 ||
    (selectedTargets.includes("TRENDLINE") && !detectedTrendline) ||
    (selectedTargets.includes("SUPPORT") &&
      index + selectedCount >
        (marketIntelligence?.supportLevels?.length ?? 0)) ||
    (selectedTargets.includes("RESISTANCE") &&
      index + selectedCount >
        (marketIntelligence?.resistanceLevels?.length ?? 0))
  ) {
    return;
  }

  setRemovedGabyHighlightState({
    chartKey: dynamicChartKey,
    ids: [],
  });

  setGabyAnnotationIndex(index);
  setGabyAnnotationCount(selectedCount);
  setGabyAnnotations(selectedTargets);

  return;
}

if (action === "SHOW" && target === "TRENDLINE") {
  setRemovedGabyHighlightState((prev) => ({
    chartKey: dynamicChartKey,
    ids:
      prev.chartKey === dynamicChartKey
        ? prev.ids.filter((id) => id !== liveTrendlineId)
        : [],
  }));

  setGabyAnnotations((prev) =>
    prev.includes("TRENDLINE")
      ? prev
      : [...prev, "TRENDLINE"]
  );

  return;
}

if (action === "SHOW") {
  setRemovedGabyHighlightState({
    chartKey: dynamicChartKey,
    ids: [],
  });

  setGabyScenarioArrows([]);

  const availableCount =
    target === "RESISTANCE"
      ? marketIntelligence?.resistanceLevels?.length ?? 0
      : target === "SUPPORT"
      ? marketIntelligence?.supportLevels?.length ?? 0
      : target === "BOTH"
      ? Math.max(
          marketIntelligence?.supportLevels?.length ?? 0,
          marketIntelligence?.resistanceLevels?.length ?? 0
        )
      : count;

  setGabyAnnotationCount(
    count >= availableCount && availableCount > 0
      ? availableCount
      : count
  );

setGabyAnnotationIndex(
  Math.max(0, Number(command?.index) || 0)
);

setGabyAnnotations(targets);
}
};
}
