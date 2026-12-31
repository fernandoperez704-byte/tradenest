"use client";

import { useState, useEffect, useMemo } from "react";

import {
  getRejectionCandles,
  type getMarketIntelligence,
} from "@/lib/gabyMarketIntelligence";

import type { DetectedTrendline } from "@/lib/marketTrendline";

import type {
  AssetSymbol,
  PricePoint,
} from "../types/simulator";

import type { StockSymbol } from "../data/stockWatchlist";

import type { GabyChartHighlight } from "../types/gabyChartHighlight";

export type GabyAnnotationKey =
  | "SUPPORT"
  | "RESISTANCE"
  | "TRENDLINE";

export function useGabyHighlightState() {

const [gabyChartHighlights, setGabyChartHighlights] =
  useState<GabyChartHighlight[]>([]);
  const [pinnedGabyChartHighlights, setPinnedGabyChartHighlights] =
  useState<GabyChartHighlight[]>([]);
   const [gabyScenarioArrows, setGabyScenarioArrows] =
   useState<GabyChartHighlight[]>([]);
   const [gabyAreaHighlights, setGabyAreaHighlights] =
   useState<GabyChartHighlight[]>([]);

const [removedGabyHighlightState, setRemovedGabyHighlightState] =
  useState<{
    chartKey: string;
    ids: string[];
  }>({
    chartKey: "",
    ids: [],
  });

const [gabyDynamicDrawingState, setGabyDynamicDrawingState] =
  useState<{
    chartKey: string;
    highlights: Extract<
      GabyChartHighlight,
      { type: "DYNAMIC" }
    >[];
  }>({
    chartKey: "",
    highlights: [],
  });




const [gabyAnnotations, setGabyAnnotations] =
  useState<GabyAnnotationKey[]>([]);


const [pinnedLoaded, setPinnedLoaded] =
  useState(false);

useEffect(() => {


  const savedHighlights = localStorage.getItem(
    "tradenestx-pinned-gaby-chart-highlights"
  );

  if (savedHighlights) {
    setPinnedGabyChartHighlights(
      JSON.parse(savedHighlights)
    );
  }

  setPinnedLoaded(true);
}, []);



useEffect(() => {
  if (!pinnedLoaded) return;

  localStorage.setItem(
    "tradenestx-pinned-gaby-chart-highlights",
    JSON.stringify(pinnedGabyChartHighlights)
  );
}, [
  pinnedGabyChartHighlights,
  pinnedLoaded,
]);

  const [gabyAnnotationCount, setGabyAnnotationCount] =
  useState(1);

 const [gabyAnnotationIndex, setGabyAnnotationIndex] =
  useState(0);

  return {
  gabyChartHighlights,
  setGabyChartHighlights,
  pinnedGabyChartHighlights,
  setPinnedGabyChartHighlights,
  gabyScenarioArrows,
  setGabyScenarioArrows,
  gabyAreaHighlights,
  setGabyAreaHighlights,
  removedGabyHighlightState,
  setRemovedGabyHighlightState,
  gabyDynamicDrawingState,
  setGabyDynamicDrawingState,
  gabyAnnotations,
  setGabyAnnotations,
  gabyAnnotationCount,
  setGabyAnnotationCount,
  gabyAnnotationIndex,
  setGabyAnnotationIndex,
  };
}

type HighlightLifecycleOptions = {
  marketMode:
    | "SPOT"
    | "FUTURES"
    | "COINBASE_FUTURES"
    | "STOCKS"
    | "GLOBAL_FUTURES";

  selectedSymbol: AssetSymbol | StockSymbol;
  selectedTimeframe: string;
  candlesReadyFor: string;
  history: PricePoint[];

  marketIntelligence: ReturnType<typeof getMarketIntelligence> | null;
  detectedTrendline: DetectedTrendline | null;
  user: { id: string } | null | undefined;

  highlightState: ReturnType<typeof useGabyHighlightState>;
};

export function useGabyHighlightLifecycle({
  marketMode,
  selectedSymbol,
  selectedTimeframe,
  candlesReadyFor,
  history,
  marketIntelligence,
  detectedTrendline,
  user,
  highlightState,
}: HighlightLifecycleOptions) {
  const {
  gabyChartHighlights,
  setGabyChartHighlights,
  pinnedGabyChartHighlights,
  setPinnedGabyChartHighlights,
  gabyScenarioArrows,
  setGabyScenarioArrows,
  gabyAreaHighlights,
  setGabyAreaHighlights,
  removedGabyHighlightState,
  setRemovedGabyHighlightState,
  gabyDynamicDrawingState,
  setGabyDynamicDrawingState,
  gabyAnnotations,
  setGabyAnnotations,
  gabyAnnotationCount,
  setGabyAnnotationCount,
  gabyAnnotationIndex,
  setGabyAnnotationIndex,
  } = highlightState;

const dynamicChartKey = JSON.stringify([
  marketMode,
  selectedSymbol,
  selectedTimeframe,
]);

const [gabyNavigationSession, setGabyNavigationSession] =
  useState<{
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
      annotations: typeof gabyAnnotations;
      index: number;
      count: number;
      scenarioArrows: typeof gabyScenarioArrows;
      areaHighlights: typeof gabyAreaHighlights;
      dynamicDrawings: typeof gabyDynamicDrawingState;
      removedHighlights: typeof removedGabyHighlightState;
    };
  } | null>(null);

const gabyNavigationChartReady =
  candlesReadyFor ===
    `${marketMode}-${selectedSymbol}-${selectedTimeframe}` &&
  history.length > 0;

function clearGabyNavigationDrawings() {
  setGabyAnnotations([]);
  setGabyScenarioArrows([]);
  setGabyAreaHighlights([]);

  setGabyDynamicDrawingState({
    chartKey: "",
    highlights: [],
  });

  setRemovedGabyHighlightState({
    chartKey: "",
    ids: [],
  });
}

const liveTrendlineId = `trendline-${dynamicChartKey}`;

const gabyDynamicHighlights = useMemo(
  () =>
    gabyDynamicDrawingState.chartKey === dynamicChartKey
      ? gabyDynamicDrawingState.highlights
      : [],
  [gabyDynamicDrawingState, dynamicChartKey]
);

const activePinnedGabyChartHighlights = useMemo(
  () =>
    pinnedGabyChartHighlights.filter(
      (highlight) =>
        highlight.chartKey === dynamicChartKey
    ),
  [pinnedGabyChartHighlights, dynamicChartKey]
);

useEffect(() => {
  const navigation = gabyNavigationSession;

  if (!navigation) return;

  if (
    navigation.userId !== (user?.id ?? "") ||
    navigation.marketMode !== marketMode ||
    navigation.symbol !== selectedSymbol ||
    navigation.destinationTimeframe !== selectedTimeframe
  ) {
    setGabyNavigationSession(null);
    clearGabyNavigationDrawings();
    return;
  }

  if (!gabyNavigationChartReady) return;

  if (navigation.returning) {
    const original = navigation.original;

    setGabyAnnotations(
      navigation.pendingTargets ?? original.annotations
    );

    setGabyAnnotationIndex(
      navigation.pendingTargets === null ? original.index : 0
    );

    setGabyAnnotationCount(
      navigation.pendingTargets === null ? original.count : 1
    );

    setGabyScenarioArrows(original.scenarioArrows);
    setGabyAreaHighlights(original.areaHighlights);
    setGabyDynamicDrawingState(original.dynamicDrawings);
    setRemovedGabyHighlightState(original.removedHighlights);

    setGabyNavigationSession(null);
    return;
  }

  if (navigation.pendingTargets !== null) {
    setGabyAnnotationIndex(0);
    setGabyAnnotationCount(1);
    setGabyAnnotations(navigation.pendingTargets);

    setGabyNavigationSession({
      ...navigation,
      pendingTargets: null,
    });
  }
}, [
  gabyNavigationSession,
  gabyNavigationChartReady,
  marketMode,
  selectedSymbol,
  selectedTimeframe,
  user?.id,
]);

useEffect(() => {
  const removedIds = new Set(
    removedGabyHighlightState.chartKey === dynamicChartKey
      ? removedGabyHighlightState.ids
      : []
  );

  const highlights: GabyChartHighlight[] = [
    ...activePinnedGabyChartHighlights,
    ...gabyScenarioArrows,
    ...gabyAreaHighlights,
    ...gabyDynamicHighlights,
  ];

  gabyScenarioArrows.forEach((arrow) => {
    if (arrow.type !== "SCENARIO_ARROW") return;

    const levels =
      arrow.direction === "DOWN"
        ? marketIntelligence?.supportLevels
        : marketIntelligence?.resistanceLevels;

    if (!levels) return;

    [arrow.startPrice, arrow.targetPrice].forEach((price, index) => {
      const zone = levels.find(
        (level) =>
          price >= level.low - 0.01 &&
          price <= level.high + 0.01
      );

      if (!zone) return;

      highlights.push({
        id: `gaby-scenario-zone-${index}`,
        type: arrow.direction === "DOWN" ? "SUPPORT" : "RESISTANCE",
        low: zone.low,
        high: zone.high,
      });
    });
  });

  if (
    gabyAnnotations.includes("TRENDLINE") &&
    detectedTrendline &&
    history.length > 0 &&
    candlesReadyFor ===
      `${marketMode}-${selectedSymbol}-${selectedTimeframe}`
  ) {
    const latestTime = Number(history.at(-1)?.time);

    const extendLine = (line: typeof detectedTrendline.upper) => {
      const start = Number(line.startTime);
      const end = Number(line.endTime);

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        !Number.isFinite(latestTime) ||
        start <= 0 ||
        end <= start ||
        latestTime < end
      ) {
        return null;
      }

      const slope =
        (line.endPrice - line.startPrice) / (end - start);

      const endPrice =
        line.endPrice + slope * (latestTime - end);

      if (!Number.isFinite(endPrice) || endPrice <= 0) {
        return null;
      }

      return {
        ...line,
        endTime: latestTime,
        endPrice,
      };
    };

    const upper = extendLine(detectedTrendline.upper);
    const lower = extendLine(detectedTrendline.lower);

    if (upper && lower) {
      highlights.push({
        id: liveTrendlineId,
        type: "TRENDLINE",
        direction: detectedTrendline.direction,
        upper,
        lower,
      });
    }
  }

const supports =
  marketIntelligence?.supportLevels?.slice(
    gabyAnnotationIndex,
    gabyAnnotationIndex + gabyAnnotationCount
  ) ?? [];

const resistances =
  marketIntelligence?.resistanceLevels?.slice(
    gabyAnnotationIndex,
    gabyAnnotationIndex + gabyAnnotationCount
  ) ?? [];

  if (gabyAnnotations.includes("SUPPORT")) {
    supports.forEach((zone: any, index: number) => {
      const id = `support-${selectedSymbol}-${selectedTimeframe}-${index}`;

      if (removedIds.has(id)) return;

      highlights.push({
        id,
        type: "SUPPORT",
        low: zone.low,
        high: zone.high,
      });

      const supportLevel = (zone.low + zone.high) / 2;

      getRejectionCandles(history, supportLevel, "SUPPORT").forEach(
        (candle, candleIndex) => {
          highlights.push({
            id: `support-candle-${selectedSymbol}-${selectedTimeframe}-${index}-${candleIndex}`,
            type: "CANDLE",
            time: Number(candle.time),
            high: candle.high,
            low: candle.low,
            reason: "Support defense",
          });
        }
      );
    });
  }

  if (gabyAnnotations.includes("RESISTANCE")) {
    resistances.forEach((zone: any, index: number) => {
      const id = `resistance-${selectedSymbol}-${selectedTimeframe}-${index}`;

      if (removedIds.has(id)) return;

      highlights.push({
        id,
        type: "RESISTANCE",
        low: zone.low,
        high: zone.high,
      });

      const resistanceLevel = (zone.low + zone.high) / 2;

      getRejectionCandles(history, resistanceLevel, "RESISTANCE").forEach(
        (candle, candleIndex) => {
          highlights.push({
            id: `resistance-candle-${selectedSymbol}-${selectedTimeframe}-${index}-${candleIndex}`,
            type: "CANDLE",
            time: Number(candle.time),
            high: candle.high,
            low: candle.low,
            reason: "Resistance rejection",
          });
        }
      );
    });
  }


  const visibleHighlights = highlights.filter(
    (highlight) => !removedIds.has(highlight.id)
  );

  setGabyChartHighlights((prev) => {
    if (JSON.stringify(prev) === JSON.stringify(visibleHighlights)) {
      return prev;
    }

    return visibleHighlights;
  });
}, [
  removedGabyHighlightState,
  dynamicChartKey,
  gabyAnnotations,
  gabyAnnotationCount,
  gabyAnnotationIndex,
  activePinnedGabyChartHighlights,
  gabyScenarioArrows,
  gabyAreaHighlights,
  gabyDynamicHighlights,
  marketIntelligence?.supportLevels,
  marketIntelligence?.resistanceLevels,
  detectedTrendline,
  liveTrendlineId,
  history,
  candlesReadyFor,
  marketMode,
  selectedSymbol,
  selectedTimeframe,
]);

  return {
  dynamicChartKey,
  gabyNavigationSession,
  setGabyNavigationSession,
  gabyNavigationChartReady,
  clearGabyNavigationDrawings,
  liveTrendlineId,
  gabyDynamicHighlights,
  activePinnedGabyChartHighlights,
  };
}

export function buildGabyHighlightDisplayState(
  highlightState: ReturnType<typeof useGabyHighlightState>,
  lifecycle: ReturnType<typeof useGabyHighlightLifecycle>
) {
  const {
  gabyChartHighlights,
  setGabyChartHighlights,
  pinnedGabyChartHighlights,
  setPinnedGabyChartHighlights,
  gabyScenarioArrows,
  setGabyScenarioArrows,
  gabyAreaHighlights,
  setGabyAreaHighlights,
  removedGabyHighlightState,
  setRemovedGabyHighlightState,
  gabyDynamicDrawingState,
  setGabyDynamicDrawingState,
  gabyAnnotations,
  setGabyAnnotations,
  gabyAnnotationCount,
  setGabyAnnotationCount,
  gabyAnnotationIndex,
  setGabyAnnotationIndex,
  } = highlightState;

  const {
  dynamicChartKey,
  gabyNavigationSession,
  setGabyNavigationSession,
  gabyNavigationChartReady,
  clearGabyNavigationDrawings,
  liveTrendlineId,
  gabyDynamicHighlights,
  activePinnedGabyChartHighlights,
  } = lifecycle;

const clearTemporaryGabyHighlights = () => {
  setGabyNavigationSession(null);
  setGabyAnnotations([]);
  setGabyScenarioArrows([]);
  setGabyAreaHighlights([]);

  setGabyDynamicDrawingState({
    chartKey: dynamicChartKey,
    highlights: [],
  });
};

const activeAnnotationTypes = Array.from(
  new Set<GabyAnnotationKey>(
    gabyChartHighlights.flatMap(({ type }) =>
      type === "SUPPORT" ||
      type === "RESISTANCE" ||
      type === "TRENDLINE"
        ? [type]
        : []
    )
  )
);

const visiblePinnedIds = new Set(
  activePinnedGabyChartHighlights.map(
    (highlight) => highlight.id
  )
);

const chartHighlightState = {
  visible: gabyChartHighlights.length > 0,

  engineHighlights: gabyChartHighlights
    .filter((highlight) => highlight.type !== "DYNAMIC")
    .map((highlight) => ({
      ...highlight,
      pinned: visiblePinnedIds.has(highlight.id),
    })),

  dynamicDrawings: gabyChartHighlights
    .filter((highlight) => highlight.type === "DYNAMIC")
    .map((highlight) => ({
      ...highlight,
      pinned: visiblePinnedIds.has(highlight.id),
    })),

  pinned: gabyChartHighlights.some(
    (highlight) => visiblePinnedIds.has(highlight.id)
  ),

  type:
    activeAnnotationTypes.length === 1
      ? activeAnnotationTypes[0]
      : null,

  price: null,

pinnedHighlights: activePinnedGabyChartHighlights
  .filter(
    (
      highlight
    ): highlight is Extract<
      GabyChartHighlight,
      { type: "SUPPORT" | "RESISTANCE" }
    > =>
      highlight.type === "SUPPORT" ||
      highlight.type === "RESISTANCE"
  )
  .map((highlight) => ({
    id: highlight.id,
    type: highlight.type,
    low: highlight.low,
    high: highlight.high,
  })),
};
  return {
  clearTemporaryGabyHighlights,
  activeAnnotationTypes,
  visiblePinnedIds,
  chartHighlightState,
  };
}
