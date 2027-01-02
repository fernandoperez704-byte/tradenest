import { getChartVolatilityAnalysis } from "@/lib/market/marketVolatility";
import { validateGabyThemeCommand } from "@/lib/gaby/core/gabyThemeCommand";
import { GET as getStockMarketClock } from "@/app/api/stock-market-status/route";
import {
  validateGabyToolbarCommand,
  validateGabyEngineSelection,
  isGabyDrawingTool,
} from "@/app/simulator/types/gabyChartCommand";
import { createGabyMarketDataLoader } from "@/lib/gaby/core/gabyMarketDataContext";
import { readGabySpotDailyScan } from "@/lib/market/marketScannerCache";
import { readGabyStockDailyScan } from "@/lib/market/stockMarketScannerCache";
import {
  validateGabyTimeframeCommand,
  validateGabyChartDestination,
} from "@/lib/gaby/core/gabyChartNavigation";
import { loadGabyBasicLearningProgress } from "@/lib/gaby/core/gabyLearningProgress";
import { buildGabyAccountSnapshot } from "@/lib/gaby/core/gabyAccountContext";
import {
  loadGabyWebsiteAccountSnapshot,
  loadGabyPortfolioValuation,
} from "@/lib/gaby/core/gabyPortfolioValuationContext";
import {
  getGabyRequestedAction,
  getGabyDrawingCount,
  normalizeGabyActionFeedback,
  type GabyActionFeedback,
} from "@/lib/gaby/core/gabyActionFeedback";

import { auth, currentUser } from "@clerk/nextjs/server";
import { isPaidUser } from "@/lib/subscription";
import {
  classifyGabyTopic,
  OFF_TOPIC_REDIRECT,
  getGabyWebsiteLesson,
} from "@/lib/gaby/core/gabyAccessPolicy";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import { getGabyStructuralEvidence } from "@/lib/gabyMarketIntelligence";
import {
  withGabyUsageMeter,
  enableGabyFreeAllowance,
  GabyAllowanceError,
} from "@/lib/gaby/core/gabyEngine";
import {
  deferGabyContext,
  type GabyAvailableContext,
} from "@/lib/gaby/core/gabyContextTool";

import {
  loadTraderReviewSnapshot,
  buildTraderDevelopmentReportFromSnapshot,
} from "@/lib/traderDevelopment/report";
import { getDailyMarketBrief } from "@/lib/news/getDailyMarketBrief";
import {
  checkGabyCostAllowance,
  acquireGabyRequest,
  releaseGabyRequest,
} from "@/lib/gabyUsage";
import { getGabyLongTermMemory } from "@/lib/gaby/memory/gabyMemoryStorage";
import {
  converseWithGaby,
  converseWithSimulatorGaby,
  converseWithWebsiteGaby,
  type GabyConversationMessage,
} from "@/lib/gaby/core/gabyIntelligence";

import {
  validateGabyMemoryAction,
} from "@/lib/gaby/memory/gabyMemoryFilter";

import {
  commitGabyMemoryAction,
} from "@/lib/gaby/memory/gabyMemoryStorage";

import {
  noMemory,
} from "@/lib/gaby/memory/gabyMemoryTypes";

import { adminDb } from "@/lib/firebaseAdmin";
import { validateGabyDiagram } from "@/lib/gaby/core/gabyDiagram";
import { buildGabyMarketVisual } from "@/lib/gaby/core/gabyMarketVisual";
import {
  buildSpotOrderPreview,
  getSpotOrderFeeRate,
  isPositiveOrderNumber,
} from "@/app/simulator/data/spotOrderEconomics";
import { getCoinbaseSpotVolumeUnit } from "@/lib/market/coinbaseCandles";

import type {
  GabyChartDrawing,
  GabyChartPoint,
  GabyDrawingColor,
} from "@/app/simulator/types/gabyChartHighlight";

async function getSavedConversations(userId: string, limit: number) {
  const snapshot = await adminDb
    .collection("gabyConversationHistory")
    .doc(userId)
    .collection("conversations")
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();

  console.log("[Gaby Saved Conversations]", {
    requestedCount: limit,
    returnedDocuments: snapshot.size,
  });

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      question: data.question,
      answer: data.answer,
      topic: data.topic ?? null,
      createdAt:
        data.createdAt?.toDate?.()?.toISOString() ?? null,
    };
  });
}

function deferSavedConversations(userId: string) {
  const pending = new Map<
    number,
    ReturnType<typeof getSavedConversations>
  >();

  return (limit: number) => {
    let request = pending.get(limit);

    if (!request) {
      request = getSavedConversations(userId, limit);
      pending.set(limit, request);
    }

    return request;
  };
}

function getReviewedTrades(
  snapshot: Awaited<ReturnType<typeof loadTraderReviewSnapshot>>
) {
  const reviews = snapshot.docs
    .map((doc) => {
      const data = doc.data();
      const raw = data.review ?? data;
      const engine = raw.engine ?? null;

      const tradeResult = data.tradeResult;
      const tradeContext = data.tradeContext;
      const coin = raw.coin ?? data.coin ?? null;
      const mode = raw.mode ?? data.mode ?? engine?.mode ?? null;

      const openedAt = tradeContext?.createdAt;
      const closedAt = tradeResult?.closedAt;
      const entryPrice = tradeResult?.entryPrice;
      const exitPrice = tradeResult?.exitPrice;

      const savedChartTrade =
        mode === "SPOT" &&
        typeof coin === "string" &&
        /^[A-Z0-9]{1,20}$/.test(coin) &&
        typeof openedAt === "string" &&
        typeof closedAt === "string" &&
        Number.isFinite(Date.parse(openedAt)) &&
        Number.isFinite(Date.parse(closedAt)) &&
        Date.parse(closedAt) >= Date.parse(openedAt) &&
        typeof entryPrice === "number" &&
        Number.isFinite(entryPrice) &&
        entryPrice > 0 &&
        typeof exitPrice === "number" &&
        Number.isFinite(exitPrice) &&
        exitPrice > 0 &&
        typeof engine?.timeframe === "string" &&
        [
          "1M", "5M", "15M", "30M", "1H",
          "2H", "4H", "6H", "1D", "1W", "1MO",
        ].includes(engine.timeframe)
          ? {
              coin,
              entryPrice,
              exitPrice,
              closedAt,
              tradeContext: {
                createdAt: openedAt,
              },
            }
          : null;

      const createdAt = raw.createdAt ?? data.createdAt;

      const timestamp =
        typeof createdAt?.toMillis === "function"
          ? createdAt.toMillis()
          : new Date(createdAt ?? 0).getTime();

      return {
        ...raw,
        ...(engine ?? {}),

        engine,
        savedChartTrade,
        snapshotId: raw.snapshotId ?? data.snapshotId ?? doc.id,
        coin: raw.coin ?? data.coin ?? null,
        mode: raw.mode ?? data.mode ?? engine?.mode ?? null,

        createdAt: Number.isFinite(timestamp)
          ? new Date(timestamp).toISOString()
          : null,

        sortTime: Number.isFinite(timestamp)
          ? timestamp
          : 0,
      };
    })
    .filter((review) => {
      const result = String(
        review.result ??
          review.outcome ??
          review.automaticReview?.result ??
          ""
      ).toUpperCase();

      return result !== "" && result !== "OPEN";
    })
    .sort((a, b) => b.sortTime - a.sortTime);

  return {
    totalReviewedTrades: reviews.length,
    latestReview: reviews[0] ?? null,
    recentReviews: reviews.slice(0, 20),
  };
}

function validateDynamicChartDrawings(
  value: unknown,
  market: any
): GabyChartDrawing[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > 30
  ) {
    return null;
  }

  const history: any[] = Array.isArray(market.history)
    ? market.history
    : [];


  const positive = (v: unknown): v is number =>
    typeof v === "number" &&
    Number.isFinite(v) &&
    v > 0;

  const normalizeTime = (value: unknown): number => {
    if (
      typeof value !== "number" &&
      typeof value !== "string"
    ) {
      return NaN;
    }

    const numeric = Number(value);

    if (Number.isFinite(numeric) && numeric > 0) {
      return numeric < 100000000000
        ? numeric * 1000
        : numeric;
    }

    return typeof value === "string"
      ? Date.parse(value)
      : NaN;
  };

  const candleTimes = new Set<number>(
    history
      .map((candle) => normalizeTime(candle?.time))
      .filter((time) => Number.isFinite(time) && time > 0)
  );

  const latestTime = Math.max(...candleTimes);

  const prices = [
    market.currentPrice,
    ...history.flatMap((candle) => [
      candle?.open,
      candle?.high,
      candle?.low,
      candle?.close,
    ]),
  ].filter(positive);

  if (prices.length === 0) return null;

  const minPrice = Math.min(...prices) / 2;
  const maxPrice = Math.max(...prices) * 2;

  const validPrice = (price: unknown): price is number =>
    positive(price) &&
    price >= minPrice &&
    price <= maxPrice;

  const colors: GabyDrawingColor[] = [
    "cyan",
    "green",
    "red",
    "amber",
    "white",
    "muted",
    "violet",
    "blue",
  ];

  const cleanLabel = (value: unknown) =>
    typeof value === "string"
      ? value.trim().slice(0, 120) || undefined
      : undefined;

  const hypotheticalLabel = (label?: string) =>
    label?.startsWith("Hypothetical:")
      ? label
      : `Hypothetical: ${label || "scenario"}`.slice(0, 120);

  const validatePoint = (
    raw: any
  ): GabyChartPoint | null => {
    if (!raw || typeof raw !== "object") {
      return null;
    }

    const time = normalizeTime(raw.time);
    const futureBars = raw.futureBars ?? 0;

    if (
      !candleTimes.has(time) ||
      !Number.isInteger(futureBars) ||
      futureBars < 0 ||
      futureBars > 30 ||
      (futureBars > 0 && time !== latestTime)
    ) {
      return null;
    }

    let price = raw.price;

    // Resolve observed candle coordinates deterministically.
    if (raw.candlePrice !== undefined) {
      const anchor = raw.candlePrice;

      if (
        futureBars !== 0 ||
        (
          anchor !== "OPEN" &&
          anchor !== "HIGH" &&
          anchor !== "LOW" &&
          anchor !== "CLOSE"
        )
      ) {
        return null;
      }

      const candle = history.find(
        item => normalizeTime(item?.time) === time
      );

      if (!candle) return null;

      price = candle[anchor.toLowerCase()];
    }

    if (!validPrice(price)) {
      return null;
    }


    return {
      time,
      price,
      ...(futureBars > 0 ? { futureBars } : {}),
    };
  };

  const resolveReference = (
    raw: any
  ): GabyChartDrawing | null => {
    if (
      raw.target !== "SUPPORT" &&
      raw.target !== "RESISTANCE"
    ) {
      return null;
    }

    const isSupport = raw.target === "SUPPORT";

    const levels = isSupport
      ? market.supportLevels
      : market.resistanceLevels;

    const availableLevels = Array.isArray(levels)
      ? levels
      : [];

    const selection = raw.selection ?? "NEAREST";

    let reference: any;

    if (selection === "NEAREST") {
      reference = isSupport
        ? market.nearestSupport
        : market.nearestResistance;
    } else if (selection === "NEXT") {
      reference = isSupport
        ? market.nextSupport
        : market.nextResistance;
    } else if (selection === "INDEX") {
      if (
        !Number.isInteger(raw.index) ||
        raw.index < 0 ||
        raw.index >= availableLevels.length
      ) {
        return null;
      }

      reference = availableLevels[raw.index];
    } else {
      return null;
    }

    if (reference == null) return null;

    const color: GabyDrawingColor =
      isSupport ? "green" : "red";

    const role = isSupport ? "SUPPORT" : "RESISTANCE";

    const name = isSupport
      ? "Engine support"
      : "Engine resistance";

    const getZone = (level: any) => {
      if (
        validPrice(level?.low) &&
        validPrice(level?.high) &&
        level.high >= level.low
      ) {
        return {
          low: level.low as number,
          high: level.high as number,
        };
      }

      return null;
    };

    const referencePrice =
      typeof reference === "number"
        ? reference
        : reference?.price;

    let zone = getZone(reference);

    if (!zone && validPrice(referencePrice)) {
      for (const level of availableLevels) {
        const candidate = getZone(level);

        if (
          candidate &&
          referencePrice >= candidate.low &&
          referencePrice <= candidate.high
        ) {
          zone = candidate;
          break;
        }
      }
    }

    if (zone) {
      return {
        kind: "PRICE_ZONE",
        low: zone.low,
        high: zone.high,
        color,
        role,
        label: `${name}: ${zone.low} – ${zone.high}`,
      };
    }

    if (validPrice(referencePrice)) {
      return {
        kind: "LEVEL",
        price: referencePrice,
        color,
        role,
        dashed: true,
        label: `${name}: ${referencePrice}`,
      };
    }

    return null;
  };

  const drawings: GabyChartDrawing[] = [];

  for (const raw of value) {
    if (!raw || typeof raw !== "object") {
      return null;
    }

    if (raw.kind === "REFERENCE") {
      const reference = resolveReference(raw);

      if (!reference) return null;

      drawings.push(reference);
      continue;
    }

    const requestedColor = raw.color ?? "white";

    if (!colors.includes(requestedColor)) {
      return null;
    }

    const role = raw.role ?? "GENERAL";

    if (
      role !== "GENERAL" &&
      role !== "SUPPORT" &&
      role !== "RESISTANCE"
    ) {
      return null;
    }

    const color: GabyDrawingColor =
      role === "SUPPORT"
        ? "green"
        : role === "RESISTANCE"
          ? "red"
          : requestedColor === "green" || requestedColor === "red"
            ? "white"
            : requestedColor;
    const label = cleanLabel(raw.label);

    switch (raw.kind) {
      case "PATH": {
        if (
          !Array.isArray(raw.points) ||
          raw.points.length < 2 ||
          raw.points.length > 40
        ) {
          return null;
        }

        const points: GabyChartPoint[] = [];

        for (const rawPoint of raw.points) {
          const point = validatePoint(rawPoint);

          if (!point) return null;

          points.push(point);
        }

        const hypothetical = points.some(
          (point) => (point.futureBars ?? 0) > 0
        );

        drawings.push({
          kind: "PATH",
          points,
          color,
          role,
          dashed: hypothetical || raw.dashed === true,
          arrow: raw.arrow === true,
          label: hypothetical
            ? hypotheticalLabel(label)
            : label,
        });

        break;
      }

      case "ZONE": {
        const start = validatePoint(raw.start);
        const end = validatePoint(raw.end);

        if (!start || !end) return null;

        const hypothetical =
          (start.futureBars ?? 0) > 0 ||
          (end.futureBars ?? 0) > 0;

        drawings.push({
          kind: "ZONE",
          start,
          end,
          color,
          role,
          label: hypothetical
            ? hypotheticalLabel(label)
            : label,
        });

        break;
      }

      case "LEVEL": {
        if (!validPrice(raw.price)) return null;

        drawings.push({
          kind: "LEVEL",
          price: raw.price,
          color,
          role,
          dashed: raw.dashed === true,
          label,
        });

        break;
      }

      case "LABEL": {
        const point = validatePoint(raw.point);
        const text = cleanLabel(raw.text);

        if (!point || !text) return null;

        drawings.push({
          kind: "LABEL",
          point,
          color,
          role,
          text:
            (point.futureBars ?? 0) > 0
              ? hypotheticalLabel(text)
              : text,
        });

        break;
      }

      case "CANDLE_HIGHLIGHT": {
        const time = normalizeTime(raw.time);

        if (
          !Number.isSafeInteger(time) ||
          !candleTimes.has(time) ||
          (raw.futureBars ?? 0) !== 0
        ) return null;

        const candle = history.find(
          item => normalizeTime(item?.time) === time
        );

        if (!candle) return null;

        const { open, high, low, close } = candle;

        if (
          !validPrice(open) ||
          !validPrice(high) ||
          !validPrice(low) ||
          !validPrice(close) ||
          low > Math.min(open, close) ||
          high < Math.max(open, close)
        ) return null;

        drawings.push({
          kind: "CANDLE_HIGHLIGHT",
          point: { time, price: high },
          open,
          high,
          low,
          close,
          color,
          role,
          label,
        });

        break;
      }

      case "MARKER": {
        const point = validatePoint(raw.point);

        if (!point) return null;

        drawings.push({
          kind: "MARKER",
          point,
          color,
          role,
          label:
            (point.futureBars ?? 0) > 0
              ? hypotheticalLabel(label)
              : label,
        });

        break;
      }

      default:
        return null;
    }
  }

  return drawings;
}

function validateChartCommand(
  value: unknown,
  market: any,
  logAvailability = true
) {
  if (!value || typeof value !== "object" || !market) {
    return null;
  }

  const command = value as Record<string, any>;
  const { action, target } = command;

  if (
    action === "SET_DRAWING_TOOL" ||
    action === "SET_ENGINES"
  ) {
    return validateGabyToolbarCommand(command);
  }

  if (action === "SET_INDICATOR_PANEL") {
    if (
      command.panel !== "VOLUME" &&
      command.panel !== "RSI"
    ) {
      return null;
    }

    return {
      action: "SET_INDICATOR_PANEL",
      panel: command.panel,
    };
  }

  if (action === "GO_LIVE") {
    return {
      action: "GO_LIVE",
    };
  }

  if (action === "SET_CHART") {
    return validateGabyChartDestination(command);
  }

  if (action === "SET_TIMEFRAME") {
    return validateGabyTimeframeCommand(
      command,
      market.marketMode
    );
  }

  if (action === "DRAW") {
    const drawings = validateDynamicChartDrawings(
      command.drawings,
      market
    );

    if (!drawings) return null;

    return {
      action: "DRAW",
      target: "DYNAMIC",
      mode:
        command.mode === "APPEND"
          ? "APPEND"
          : "REPLACE",
      drawings,
    };
  }

  if (action === "REMOVE" && target === "HIGHLIGHT") {
    if (
      !Array.isArray(command.ids) ||
      command.ids.length === 0 ||
      command.ids.length > 30 ||
      !command.ids.every(
        (id: unknown) => typeof id === "string"
      )
    ) {
      return null;
    }

    const state = market.chartHighlightState;

    const existingHighlights = [
      ...(Array.isArray(state?.dynamicDrawings)
        ? state.dynamicDrawings
        : []),
      ...(Array.isArray(state?.engineHighlights)
        ? state.engineHighlights
        : []),
    ];

    const availableIds = new Set(
      existingHighlights.map(
        (highlight: any) => highlight?.id
      )
    );

    const ids = Array.from(
      new Set<string>(command.ids)
    );

    if (!ids.every((id) => availableIds.has(id))) {
      return null;
    }

    return {
      action: "REMOVE",
      target: "HIGHLIGHT",
      ids,
    };
  }

  if (
    (action === "REMOVE" || action === "PIN") &&
    target === "DYNAMIC"
  ) {
    if (command.ids !== undefined) {
      if (
        !Array.isArray(command.ids) ||
        command.ids.length === 0 ||
        command.ids.length > 30 ||
        !command.ids.every(
          (id: unknown) => typeof id === "string"
        )
      ) {
        return null;
      }

      const currentDrawings = Array.isArray(
        market.chartHighlightState?.dynamicDrawings
      )
        ? market.chartHighlightState.dynamicDrawings
        : [];

      const availableIds = new Set(
        currentDrawings
          .filter(
            (drawing: any) =>
              action !== "PIN" ||
              drawing?.pinned !== true
          )
          .map((drawing: any) => drawing?.id)
      );

      const ids = Array.from(
        new Set<string>(command.ids)
      );

      if (
        !ids.every((id) => availableIds.has(id))
      ) {
        return null;
      }

      return {
        action,
        target: "DYNAMIC",
        ids,
      };
    }

    if (action === "PIN") {
      return null;
    }

    return {
      action: "REMOVE",
      target: "DYNAMIC",
    };
  }

  const positive = (v: unknown): v is number =>
    typeof v === "number" && Number.isFinite(v) && v > 0;

  const label =
    typeof command.label === "string"
      ? command.label.slice(0, 120)
      : undefined;

  const supports = Array.isArray(market.supportLevels)
    ? market.supportLevels
    : [];

  const resistances = Array.isArray(market.resistanceLevels)
    ? market.resistanceLevels
    : [];

  const hasRenderableZones = (
    levels: any[],
    index: number,
    count: number
  ) => {
    const selected = levels.slice(index, index + count);

    return (
      selected.length === count &&
      selected.every(
        (zone) =>
          positive(zone?.low) &&
          positive(zone?.high) &&
          zone.high >= zone.low
      )
    );
  };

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
      return null;
    }

    const targets = Array.from(
      new Set<string>(command.targets)
    );

    const index = command.index ?? 0;
    const count = command.count ?? 1;

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      !Number.isInteger(count) ||
      count < 1
    ) {
      return null;
    }

    const renderableTargets = targets.filter((item) => {
      if (item === "TRENDLINE") {
        return Boolean(market.detectedTrendline);
      }

      if (item === "SUPPORT") {
        return hasRenderableZones(supports, index, count);
      }

      if (item === "RESISTANCE") {
        return hasRenderableZones(resistances, index, count);
      }

      return false;
    });

    if (
      logAvailability &&
      renderableTargets.length !== targets.length
    ) {
      console.log("[Gaby Highlight Availability]", {
        requested: targets,
        available: renderableTargets,
        unavailable: targets.filter(
          (item) => !renderableTargets.includes(item)
        ),
      });
    }

    if (renderableTargets.length === 0) {
      return null;
    }

    return {
      action,
      target,
      targets: renderableTargets,
      index,
      count,
    };
  }

  if (action === "CLEAR") {
    return { action, target: null };
  }

  if (action === "SHOW" && target === "AREA") {
    if (
      !positive(command.low) ||
      !positive(command.high) ||
      command.high < command.low
    ) {
      return null;
    }

    const startTime = command.startTime ?? null;
    const endTime = command.endTime ?? null;

    if (startTime !== null || endTime !== null) {
      if (
        !positive(startTime) ||
        !positive(endTime) ||
        endTime < startTime
      ) {
        return null;
      }

      const candleTimes = new Set(
        (Array.isArray(market.history) ? market.history : [])
          .map((candle: any) => {
            const time = Number(candle.time);

            if (Number.isFinite(time) && time > 0) {
              return time < 100000000000 ? time * 1000 : time;
            }

            return Date.parse(candle.time);
          })
      );

      if (
        !candleTimes.has(startTime) ||
        !candleTimes.has(endTime)
      ) {
        return null;
      }
    }

    return {
      action,
      target,
      low: command.low,
      high: command.high,
      startTime,
      endTime,
      label,
    };
  }

  if (action === "SCENARIO_ARROW") {
    const direction = command.direction;

    if (
      !positive(command.startPrice) ||
      !positive(command.targetPrice) ||
      !(
        (direction === "UP" &&
          target === "RESISTANCE" &&
          command.targetPrice > command.startPrice) ||
        (direction === "DOWN" &&
          target === "SUPPORT" &&
          command.targetPrice < command.startPrice)
      )
    ) {
      return null;
    }

    const levels =
      direction === "UP"
        ? [
            ...resistances,
            market.nearestResistance,
            market.nextResistance,
          ]
        : [
            ...supports,
            market.nearestSupport,
            market.nextSupport,
          ];

    const matchesLevel = (price: number) =>
      levels.some((level: any) =>
        typeof level === "number"
          ? level === price
          : positive(level?.low) && positive(level?.high)
            ? price >= level.low && price <= level.high
            : level?.price === price
      );

    if (
      !matchesLevel(command.startPrice) ||
      !matchesLevel(command.targetPrice)
    ) {
      return null;
    }

    return {
      action,
      target,
      direction,
      startPrice: command.startPrice,
      targetPrice: command.targetPrice,
      label,
    };
  }

  if (action === "SHOW" && target === "TRENDLINE") {
    return market.detectedTrendline
      ? { action, target }
      : null;
  }

  if (action === "REMOVE" && target === "AREA") {
    return { action, target };
  }

  if (
    !["SHOW", "PIN", "REMOVE"].includes(action) ||
    !["SUPPORT", "RESISTANCE", "BOTH"].includes(target)
  ) {
    return null;
  }

  if (action === "REMOVE" && target === "BOTH") {
    return null;
  }

  const supportCount =
    supports.length || (market.nearestSupport ? 1 : 0);

  const resistanceCount =
    resistances.length || (market.nearestResistance ? 1 : 0);

  const availableCount =
    target === "SUPPORT"
      ? supportCount
      : target === "RESISTANCE"
        ? resistanceCount
        : Math.min(supportCount, resistanceCount);

  const index = command.index ?? 0;
  const count = command.count ?? 1;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    !Number.isInteger(count) ||
    count < 1 ||
    index + count > availableCount
  ) {
    return null;
  }

  if (
    action === "SHOW" &&
    (
      ((target === "SUPPORT" || target === "BOTH") &&
        !hasRenderableZones(supports, index, count)) ||
      ((target === "RESISTANCE" || target === "BOTH") &&
        !hasRenderableZones(resistances, index, count))
    )
  ) {
    return null;
  }

  return { action, target, index, count };
}

async function validatePanelCommand(
  value: unknown,
  reportAvailable: boolean,
  reviewedTrades: Array<{
    snapshotId?: unknown;
    coin?: unknown;
    engine?: unknown;
    savedChartTrade?: unknown;
  }>,
  marketLoader?: unknown
) {
  if (!value || typeof value !== "object") {
    return null;
  }

  const command = value as Record<string, any>;

  if (command.action === "CLOSE") {
    return { action: "CLOSE" };
  }

  if (command.action === "KEEP") {
    return { action: "KEEP" };
  }

  if (command.action !== "SHOW") {
    return null;
  }

  const content = command.content ?? command;

  if (content.type === "TRADER_REPORT") {
    return reportAvailable
      ? {
          action: "SHOW",
          type: "TRADER_REPORT",
          title: "Trader Development Report",
        }
      : null;
  }

  if (content.type === "TRADE_REVIEW") {
    const snapshotId = content.snapshotId;

    if (typeof snapshotId !== "string") {
      return null;
    }

    const matchedReview = reviewedTrades.find(
      (review) => review.snapshotId === snapshotId
    );

    if (!matchedReview) {
      return null;
    }

    const engine = matchedReview.engine;

    return {
      action: "SHOW",
      type: "TRADE_REVIEW",
      title:
        typeof matchedReview.coin === "string"
          ? `Trade Review - ${matchedReview.coin}`
          : "Trade Review",
      snapshotId,
      ...(engine &&
      typeof engine === "object" &&
      !Array.isArray(engine)
        ? {
            data: {
              review: {
                snapshotId,
                engine,
              },
              trade: matchedReview.savedChartTrade ?? null,
            },
          }
        : {}),
    };
  }

  if (
    !["MARKET_INFO", "NEWS"].includes(content.type) ||
    typeof content.title !== "string" ||
    !content.title.trim()
  ) {
    return null;
  }

  const marketVisualRequested =
    content.type === "MARKET_INFO" &&
    content.visual?.type === "MARKET_DATA";

  const marketVisual =
    marketVisualRequested &&
    typeof marketLoader === "function"
      ? await buildGabyMarketVisual(
          content.visual,
          marketLoader as (requests: unknown) => Promise<unknown>
        )
      : null;

  const diagram =
    content.visual?.type === "DYNAMIC"
      ? validateGabyDiagram(content.visual.diagram)
      : null;

  if (
    marketVisualRequested &&
    process.env.NODE_ENV === "development"
  ) {
    console.log("[Gaby Verified Market Visual]", {
      available: marketVisual !== null,
      timeframe: marketVisual?.timeframe ?? null,
      candles: marketVisual?.timestamps.length ?? 0,
      series: marketVisual?.diagram.priceCharts?.length ?? 0,
      priceScale: marketVisual?.diagram.priceScale ?? null,
    });
  }

  const clean = (value: unknown, limit: number) =>
    typeof value === "string"
      ? value.trim().slice(0, limit)
      : undefined;

  return {
    action: "SHOW",
    content: {
      type: content.type,
      title: clean(content.title, 200),
      subtitle: clean(content.subtitle, 300),
      description:
        marketVisualRequested && !marketVisual
          ? [
              clean(content.description, 2600),
              "The requested chart is unavailable because sufficient matching historical candle data could not be retrieved.",
            ].filter(Boolean).join("\n\n")
          : clean(content.description, 3000),

      visual: marketVisual ?? (
        diagram
          ? {
              type: "DYNAMIC",
              diagram,
            }
          : null
      ),

      sections: Array.isArray(content.sections)
        ? content.sections.slice(0, 12)
            .filter(
              (section: any) =>
                typeof section?.heading === "string"
            )
            .map((section: any) => ({
              heading: clean(section.heading, 200),
              body: clean(section.body, 3000),
              items: Array.isArray(section.items)
                ? section.items
                    .filter(
                      (item: unknown) => typeof item === "string"
                    )
                    .slice(0, 12)
                    .map((item: string) => item.slice(0, 500))
                : [],
            }))
        : [],
    },
  };
}

export async function POST(req: Request) {
  return withGabyUsageMeter(() => handleGabyRequest(req));
}

function normalizeStockExecutionContext(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const data = value as Record<string, any>;

  function validPrice(value: unknown): number | null {
    return typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0
      ? value
      : null;
  }

  function validAmount(value: unknown): number | null {
    return typeof value === "number" &&
      Number.isFinite(value) &&
      value >= 0
      ? value
      : null;
  }

  function normalizeRisk(value: any) {
    if (!value || typeof value !== "object") return null;

    return {
      takeProfit: validPrice(value.takeProfit),
      stopLoss: validPrice(value.stopLoss),
    };
  }

  const quote = data.quote;
  const bestBid = validPrice(quote?.bestBid);
  const bestAsk = validPrice(quote?.bestAsk);

  const timestamp =
    typeof quote?.timestamp === "string" &&
    Number.isFinite(Date.parse(quote.timestamp))
      ? new Date(quote.timestamp).toISOString()
      : null;

  const delivery =
    quote?.delivery === "STREAM" ||
    quote?.delivery === "SNAPSHOT" ||
    quote?.delivery === "LAST_KNOWN"
      ? quote.delivery
      : null;

  const ageMs = timestamp
    ? Date.now() - Date.parse(timestamp)
    : null;

  const validSpread =
    bestBid !== null &&
    bestAsk !== null &&
    bestAsk >= bestBid;

  const fresh =
    validSpread &&
    ageMs !== null &&
    ageMs >= -2000 &&
    ageMs <= 15000 &&
    (delivery === "STREAM" || delivery === "SNAPSHOT");

  const pendingOrders = Array.isArray(data.pendingOrders)
    ? data.pendingOrders
        .slice(0, 50)
        .flatMap((order: any) => {
          if (
            !order ||
            (order.side !== "BUY" && order.side !== "SELL")
          ) {
            return [];
          }

          const quantity = validPrice(order.quantity);
          const limitPrice = validPrice(order.limitPrice);

          if (
            quantity === null ||
            !Number.isSafeInteger(quantity) ||
            limitPrice === null
          ) {
            return [];
          }

          return [{
            side: order.side,
            quantity,
            limitPrice,
            reservedCash: validAmount(order.reservedCash),
            risk: normalizeRisk(order.risk),
          }];
        })
    : [];

  return {
    marketOpen: data.marketOpen === true,
    quote: quote?.source === "ALPACA_IEX"
      ? {
          source: "ALPACA_IEX",
          depth: "LEVEL_1",
          bestBid,
          bestAsk,
          bidSizeLots: validAmount(quote.bidSizeLots),
          askSizeLots: validAmount(quote.askSizeLots),
          spread: validSpread ? bestAsk! - bestBid! : null,
          mid: validSpread ? (bestAsk! + bestBid!) / 2 : null,
          timestamp,
          delivery,
          fresh,
        }
      : null,
    ownedShares: validAmount(data.ownedShares),
    availableShares: validAmount(data.availableShares),
    averageEntryPrice: validPrice(data.averageEntryPrice),
    risk: normalizeRisk(data.risk),
    pendingOrders,
    pendingOrdersTruncated:
      Array.isArray(data.pendingOrders) &&
      data.pendingOrders.length > 50,
  };
}

async function handleGabyRequest(req: Request) {
  let requestLease: {
    userId: string;
    leaseId: string;
  } | null = null;


  try {
    const { userId } = await auth();

    console.log("[Gaby V2 Simulator Auth]", {
      authenticated: !!userId,
      founderConfigured: !!process.env.COMMUNITY_FOUNDER_USER_ID,
      verifiedFounder: !!userId && isCommunityFounder(userId),
    });

    if (!userId) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await req.json();

    if (body?.expectedUserId !== userId) {
      return Response.json(
        { error: "Account mismatch. Please refresh and try again." },
        { status: 403 }
      );
    }

    const websitePage =
      body.context === "SUPPORT"
        ? "SUPPORT"
        : body.context === "LEARN"
          ? "LEARN"
          : null;

    if (
      websitePage &&
      (
        body.marketContext !== undefined ||
        body.positionContext !== undefined ||
        body.traderDevelopmentContext !== undefined ||
        body.infoPanelContext !== undefined
      )
    ) {
      return Response.json(
        { error: "Invalid website context" },
        { status: 400 }
      );
    }

    const inputMessages = websitePage
      ? [
          ...(Array.isArray(body.conversationHistory)
            ? body.conversationHistory.slice(-10)
            : []),
          { role: "user", content: body.message },
        ]
      : body.messages;

    if (
      !Array.isArray(inputMessages) ||
      inputMessages.length === 0 ||
      inputMessages.length > 30 ||
      !inputMessages.every(
        (message: GabyConversationMessage) =>
          message &&
          (message.role === "user" ||
            message.role === "assistant") &&
          typeof message.content === "string" &&
          message.content.trim().length > 0 &&
          message.content.length <= 8000
      ) ||
      inputMessages[inputMessages.length - 1].role !== "user"
    ) {
      return Response.json(
        { error: "Invalid conversation" },
        { status: 400 }
      );
    }

    const messages: GabyConversationMessage[] =
      inputMessages.map(
        (message: GabyConversationMessage) => ({
          role: message.role,
          content: message.content,
        })
      );

    const market = body.marketContext;
    const panel = body.infoPanelContext;

    const cleanPanelText = (value: unknown, limit: number) =>
      typeof value === "string"
        ? value.trim().slice(0, limit)
        : null;

    const infoPanelState =
      panel &&
      typeof panel === "object" &&
      !Array.isArray(panel) &&
      typeof panel.open === "boolean"
        ? {
            open: panel.open,
            type: panel.open
              ? cleanPanelText(panel.type, 60)
              : null,
            title: panel.open
              ? cleanPanelText(panel.title, 200)
              : null,
          }
        : null;

    let availableContext: GabyAvailableContext | undefined;

    if (market !== undefined) {
      if (
        !market ||
        typeof market !== "object" ||
        Array.isArray(market) ||
        typeof market.selectedCoin !== "string" ||
        !market.selectedCoin.trim() ||
        typeof market.selectedTimeframe !== "string" ||
        !market.selectedTimeframe.trim() ||
        typeof market.currentPrice !== "number" ||
        !Number.isFinite(market.currentPrice) ||
        market.currentPrice <= 0 ||

        JSON.stringify(market).length > 100000
      ) {
        return Response.json(
          { error: "Invalid market context" },
          { status: 400 }
        );
      }

      const chartContext = {
        marketMode: market.marketMode ?? null,
        selectedCoin: market.selectedCoin,
        selectedTimeframe: market.selectedTimeframe,
        currentPrice: market.currentPrice,
        quoteCurrency:
          market.marketMode === "GLOBAL_FUTURES"
            ? "USDC"
            : "USD",
      };

      const chartHistory = Array.isArray(market.history)
        ? market.history
        : [];

      const volumeMetadata =
        market.marketMode === "STOCKS"
          ? {
              source: "ALPACA_STOCKS",
              unit: "shares",
              feed: "IEX",
              coverage: "IEX_SHARE_VOLUME_SPLIT_ADJUSTED_NOT_CONSOLIDATED_US_VOLUME",
              adjustment: "SPLIT",
            }
          : market.marketMode === "COINBASE_FUTURES"
            ? {
                source: "COINBASE_FUTURES",
                unit: null,
              }
            : market.marketMode === "GLOBAL_FUTURES"
              ? {
                  source: "DERIBIT_GLOBAL_FUTURES",
                  unit: null,
                }
            : typeof market.marketMode === "string" &&
                typeof market.selectedCoin === "string"
              ? {
                  source: "COINBASE_SPOT",
                  unit: getCoinbaseSpotVolumeUnit(market.selectedCoin),
                }
              : {
                  source: null,
                  unit: null,
                };

      const timeframeMinutes: Record<string, number> = {
        "1M": 1,
        "5M": 5,
        "15M": 15,
        "30M": 30,
        "1H": 60,
        "2H": 120,
        "4H": 240,
        "6H": 360,
        "1D": 1440,
        "1W": 10080,
        "1MO": 44640,
      };

      const candleMinutes =
        timeframeMinutes[market.selectedTimeframe] ?? 0;

      const recentPriceMovements = [5, 15, 30].map((minutes) => {
        if (!candleMinutes || candleMinutes > minutes) {
          return {
            minutes,
            available: false,
            reason: "Selected chart timeframe is too large",
          };
        }

        const candlesNeeded = minutes / candleMinutes;

        if (
          !Number.isInteger(candlesNeeded) ||
          chartHistory.length < candlesNeeded + 1
        ) {
          return {
            minutes,
            available: false,
            reason: "Insufficient candle history",
          };
        }

        const previousCandle =
          chartHistory[chartHistory.length - 1 - candlesNeeded];

        if (market.marketMode === "STOCKS") {
          const candles = chartHistory.slice(-(candlesNeeded + 1));
          const stepMs = candleMinutes * 60_000;

          const times = candles.map(
            (candle: any) => Number(candle?.time)
          );

          const consecutive = times.every(
            (time: number, index: number) =>
              Number.isFinite(time) &&
              time > 0 &&
              (
                index === 0 ||
                time - times[index - 1] === stepMs
              )
          );

          if (!consecutive) {
            return {
              minutes,
              available: false,
              reason: "Stock candle history contains a trading or data gap",
            };
          }

          const latestTime = times[times.length - 1];
          const ageMs = Date.now() - latestTime;

          if (
            ageMs < -60_000 ||
            ageMs > stepMs + 120_000
          ) {
            return {
              minutes,
              available: false,
              reason: "Recent stock candle data is unavailable or stale",
            };
          }

          const firstPrice = Number(candles[0]?.close);

          const lastPrice = Number(
            candles[candles.length - 1]?.close
          );

          if (
            !Number.isFinite(firstPrice) ||
            !Number.isFinite(lastPrice) ||
            firstPrice <= 0 ||
            lastPrice <= 0
          ) {
            return {
              minutes,
              available: false,
              reason: "Invalid stock candle prices",
            };
          }

          const change = lastPrice - firstPrice;

          return {
            minutes,
            available: true,
            basis: "REPORTED_STOCK_CANDLE_CLOSE_COMPARISON",
            firstCandleTime: new Date(times[0]).toISOString(),
            latestCandleTime: new Date(latestTime).toISOString(),
            change,
            changePercent: (change / firstPrice) * 100,
          };
        }

        const previousPrice = Number(previousCandle?.close);
        const latestPrice = market.currentPrice;

        if (
          !Number.isFinite(previousPrice) ||
          previousPrice <= 0
        ) {
          return {
            minutes,
            available: false,
            reason: "Invalid price data",
          };
        }

        const change = latestPrice - previousPrice;

        return {
          minutes,
          available: true,
          change,
          changePercent: (change / previousPrice) * 100,
        };
      });

      const stockDayStats =
        market.marketMode === "STOCKS"
          ? market.stockDayStats
          : null;

      function validStockDailyPrice(value: unknown): number | null {
        return typeof value === "number" &&
          Number.isFinite(value) &&
          value > 0
          ? value
          : null;
      }

      function validStockDailyTime(value: unknown): string | null {
        return typeof value === "string" &&
          Number.isFinite(Date.parse(value))
          ? new Date(value).toISOString()
          : null;
      }

      const previousStockClose =
        validStockDailyPrice(stockDayStats?.previousClose);

      const currentStockPrice =
        validStockDailyPrice(market.currentPrice);

      const stockExecution =
        market.marketMode === "STOCKS"
          ? normalizeStockExecutionContext(
              market.stockExecutionContext
            )
          : null;

      const currentMarketContext = {
          stockMarketOpen: stockExecution?.marketOpen,
          stockQuote: stockExecution?.quote,
          recentPriceMovements,
          ...chartContext,
          globalFutures:
            market.marketMode === "GLOBAL_FUTURES"
              ? market.globalFuturesMarketFacts ?? null
              : undefined,
          stockDailyStats:
            market.marketMode === "STOCKS"
              ? {
                  source: "ALPACA_IEX_SNAPSHOT",
                  changeBasis: "LATEST_PRICE_VS_PREVIOUS_DAILY_BAR_CLOSE",
                  previousClose: previousStockClose,
                  dayChangePercent:
                    currentStockPrice !== null &&
                    previousStockClose !== null
                      ? (
                          (currentStockPrice - previousStockClose) /
                          previousStockClose
                        ) * 100
                      : null,
                  dayHigh: validStockDailyPrice(stockDayStats?.dayHigh),
                  dayLow: validStockDailyPrice(stockDayStats?.dayLow),
                  dayBarTime: validStockDailyTime(stockDayStats?.dayBarTime),
                  previousDayBarTime:
                    validStockDailyTime(stockDayStats?.previousDayBarTime),
                }
              : undefined,
          priceChange24h: market.priceChange24h ?? null,
          priceHigh24h: market.priceHigh24h ?? null,
          priceLow24h: market.priceLow24h ?? null,
          marketDirection: market.marketDirection ?? null,
          structure: market.structure ?? null,
          priceLocation: market.priceLocation ?? null,
          ma7: market.ma7 ?? null,
          ma25: market.ma25 ?? null,
          ma99: market.ma99 ?? null,
          nearestSupport: market.nearestSupport ?? null,
          nearestResistance: market.nearestResistance ?? null,
          rsiAnalysis: market.rsiAnalysis ?? null,
          momentumAnalysis: market.momentumAnalysis ?? null,
          volumeAnalysis: market.volumeAnalysis ?? null,
          volatilityAnalysis:
            market.chartNavigationContext?.chartReady === true
              ? getChartVolatilityAnalysis(chartHistory)
              : null,
          volumeMetadata,
          volumeSnapshot: chartHistory.slice(-2).map((candle: any) => ({
            time: candle?.time ?? null,
            volume:
              typeof candle?.volume === "number" &&
              Number.isFinite(candle.volume) &&
              candle.volume >= 0
                ? candle.volume
                : null,
          })),
          marketAnalysisSummary: market.marketAnalysisSummary ?? null,
          detectedTrendline: market.detectedTrendline ?? null,
          marketState: market.marketState ?? null,
          controlStrength: market.controlStrength ?? null,
          moveCondition: market.moveCondition ?? null,
          maStructureExtension: market.maStructureExtension ?? null,
          fallForce: market.fallForce ?? null,
          bouncePressure: market.bouncePressure ?? null,
          momentumStage: market.momentumStage ?? null,
          marketConviction: market.marketConviction ?? null,

          indicatorPanel:
            market.indicatorPanel === "VOLUME" ||
            market.indicatorPanel === "RSI"
              ? market.indicatorPanel
              : null,

          activeEngines: validateGabyEngineSelection(market.activeEngines),

          selectedDrawingTools: Array.isArray(market.selectedDrawingTools)
            ? market.selectedDrawingTools
                .filter(isGabyDrawingTool)
                .slice(0, 1)
            : null,
          manualHorizontalLines:
            market.manualHorizontalLines ?? null,
          manualTrendLines:
            market.manualTrendLines ?? null,
          manualFibonacciDrawings:
            market.manualFibonacciDrawings ?? null,
          manualPriceRangeMeasurements:
            market.manualPriceRangeMeasurements ?? null,
          chartHighlightState:
            market.chartHighlightState ?? null,
      };

      availableContext = {
        MARKET_SCAN: deferGabyContext(
          readGabySpotDailyScan
        ),

        STOCK_MARKET_SCAN: deferGabyContext(
          readGabyStockDailyScan
        ),

        MARKET_DATA: createGabyMarketDataLoader({
          marketMode: market.marketMode,
          symbol: market.selectedCoin,
        }),

        CURRENT_MARKET:
          market.marketMode === "STOCKS"
            ? deferGabyContext(async () => {
                let stockMarketClock: {
                  source: string;
                  timeZone: string;
                  regularSessionOpen: boolean | null;
                  asOf: string | null;
                  nextOpen: string | null;
                  nextClose: string | null;
                } = {
                  source: "ALPACA_CLOCK",
                  timeZone: "America/New_York",
                  regularSessionOpen: null,
                  asOf: null,
                  nextOpen: null,
                  nextClose: null,
                };

                function validDate(value: unknown): string | null {
                  return typeof value === "string" &&
                    Number.isFinite(Date.parse(value))
                    ? value
                    : null;
                }

                try {
                  const response = await getStockMarketClock();

                  if (response.ok) {
                    const data = await response.json();
                    const asOf = validDate(data.timestamp);

                    if (
                      typeof data.isOpen === "boolean" &&
                      asOf &&
                      Math.abs(Date.now() - Date.parse(asOf)) <= 120_000
                    ) {
                      stockMarketClock = {
                        ...stockMarketClock,
                        regularSessionOpen: data.isOpen,
                        asOf,
                        nextOpen: validDate(data.nextOpen),
                        nextClose: validDate(data.nextClose),
                      };
                    }
                  }
                } catch {
                  // Unavailable status remains unknown.
                }

                return {
                  ...currentMarketContext,
                  stockMarketClock,
                };
              })
            : currentMarketContext,

        ENGINE_PATTERN_ANALYSIS: deferGabyContext(async () => ({
          ...chartContext,
          patternAnalysis: market.patternAnalysis ?? null,
          classificationStatus:
            market.patternAnalysis == null
              ? "NO_ENGINE_CLASSIFICATION"
              : "HEURISTIC_CANDIDATE_NOT_GEOMETRY_VERIFIED",
        })),

        STRUCTURAL_EVIDENCE: deferGabyContext(async () => {
          const evidence = getGabyStructuralEvidence(chartHistory);

          if (!evidence) return null;

          return {
            ...chartContext,
            ...evidence,
          };
        }),

        CANDLE_HISTORY: {
          ...chartContext,
          volumeMetadata,
          history: chartHistory.map((candle: any) => {
            const time = Number(candle?.time);

            const timeMs =
              Number.isFinite(time) && time > 0
                ? time < 100000000000
                  ? time * 1000
                  : time
                : Date.parse(candle?.time);

            const date = new Date(timeMs);

            return {
              ...candle,
              timeUtc: Number.isFinite(date.getTime())
                ? date.toISOString()
                : null,
            };
          }),
        },

        REJECTION_ANALYSIS: {
          ...chartContext,
          rejectionEducation: market.rejectionEducation ?? null,
        },

        NEAREST_SUPPORT: {
          ...chartContext,
          nearestSupport: market.nearestSupport ?? null,
          nextSupport: market.nextSupport ?? null,
          supportLevels: market.supportLevels ?? [],
        },

        NEAREST_RESISTANCE: {
          ...chartContext,
          nearestResistance: market.nearestResistance ?? null,
          nextResistance: market.nextResistance ?? null,
          resistanceLevels: market.resistanceLevels ?? [],
        },

        MARKET_DIRECTION: {
          ...chartContext,
          marketDirection: market.marketDirection ?? null,
          structure: market.structure ?? null,
          detectedTrendline: market.detectedTrendline ?? null,
          ma7: market.ma7 ?? null,
          ma25: market.ma25 ?? null,
          ma99: market.ma99 ?? null,
        },
      };
    }

    if (infoPanelState?.open) {
      availableContext = {
        ...availableContext,

        ACTIVE_INFO_PANEL: {
          ...infoPanelState,
          subtitle: cleanPanelText(panel.subtitle, 300),
          description: cleanPanelText(panel.description, 3000),
          sections: Array.isArray(panel.sections)
            ? panel.sections
                .slice(0, 12)
                .filter(
                  (section: any) =>
                    typeof section?.heading === "string"
                )
                .map((section: any) => ({
                  heading: cleanPanelText(section.heading, 200),
                  body: cleanPanelText(section.body, 3000),
                  items: Array.isArray(section.items)
                    ? section.items
                        .filter(
                          (item: unknown) =>
                            typeof item === "string"
                        )
                        .slice(0, 12)
                        .map((item: string) => item.slice(0, 500))
                    : [],
                }))
            : [],
        },
      };
    }

    const position = body.positionContext;

    if (position !== undefined) {
      if (
        !position ||
        typeof position !== "object" ||
        Array.isArray(position) ||
        JSON.stringify(position).length > 100000 ||
        (
          position.futuresPositions != null &&
          !Array.isArray(position.futuresPositions)
        ) ||
        [position.stockPositions, position.stockAveragePrices, position.stockPrices]
          .some(
            (value) =>
              value != null &&
              (typeof value !== "object" || Array.isArray(value))
          )
      ) {
        return Response.json(
          { error: "Invalid position context" },
          { status: 400 }
        );
      }

      let spotOrderPreview: Record<string, unknown> | null = null;

      const draft = position.spotOrderDraft;

      const isSpotDraftNumber = (
        value: unknown
      ): value is number | "" =>
        value === "" ||
        (
          typeof value === "number" &&
          Number.isFinite(value)
        );

      if (
        market?.marketMode === "SPOT" &&
        typeof market.selectedCoin === "string" &&
        draft &&
        typeof draft === "object" &&
        !Array.isArray(draft) &&
        (draft.side === "BUY" || draft.side === "SELL") &&
        (draft.orderType === "MARKET" || draft.orderType === "LIMIT") &&
        typeof draft.sellAll === "boolean" &&
        isSpotDraftNumber(draft.amount) &&
        isSpotDraftNumber(draft.limitPrice) &&
        isSpotDraftNumber(draft.takeProfit) &&
        isSpotDraftNumber(draft.stopLoss)
      ) {
        const ownedValue = position.positions?.[market.selectedCoin];

        const ownedQuantity =
          isPositiveOrderNumber(ownedValue) ? ownedValue : 0;

        const balance =
          typeof position.balance === "number" &&
          Number.isFinite(position.balance)
            ? position.balance
            : Number.NaN;

        const preview = buildSpotOrderPreview({
          side: draft.side,
          orderType: draft.orderType,
          amount: draft.amount,
          currentPrice:
            isPositiveOrderNumber(market.currentPrice)
              ? market.currentPrice
              : null,
          limitPrice: draft.limitPrice,
          balance,
          ownedQuantity,
          sellAll: draft.sellAll,
          takeProfit: draft.takeProfit,
          stopLoss: draft.stopLoss,
        });

        const buy = preview.isBuy ? preview.buyOrder : null;
        const sale = preview.isBuy ? null : preview.sale;

        spotOrderPreview = {
          status: "DRAFT",
          source: "Client-reported simulator order inputs",
          asset: market.selectedCoin,
          side: draft.side,
          orderType: draft.orderType,
          amountUsd:
            preview.displayedAmount === ""
              ? null
              : preview.displayedAmount,
          sellAll: !preview.isBuy && draft.sellAll,
          limitPrice:
            draft.orderType === "LIMIT" &&
            isPositiveOrderNumber(draft.limitPrice)
              ? draft.limitPrice
              : null,
          availableCash:
            Number.isFinite(balance) ? balance : null,
          ownedQuantity,
          maxBuyAmount: preview.isBuy ? preview.maxBuy : null,
          maxSellValue: preview.isBuy ? null : preview.maxSell,
          estimatedPrice: preview.estimatedExecutionPrice,
          estimatedQuantity: buy?.quantity ?? sale?.quantity ?? null,
          orderValue: buy?.notional ?? sale?.grossProceeds ?? null,
          feeRate: getSpotOrderFeeRate(draft.orderType),
          estimatedFee: buy?.entryFee ?? sale?.exitFee ?? null,
          totalRequired: buy?.totalRequired ?? null,
          netProceeds: sale?.netProceeds ?? null,
          breakEvenPriceMarketExit: buy?.breakEvenPrice ?? null,
          takeProfit:
            preview.isBuy && draft.takeProfit !== ""
              ? draft.takeProfit
              : null,
          stopLoss:
            preview.isBuy && draft.stopLoss !== ""
              ? draft.stopLoss
              : null,
          canSubmit: preview.canSubmit,
        };
      }

      availableContext = {
        ...availableContext,

        PORTFOLIO_VALUATION: deferGabyContext(async () => {
          const snapshot = buildGabyAccountSnapshot(
            position.valuationAccountSnapshot
          );

          return loadGabyPortfolioValuation(
            snapshot
              ? {
                  ...snapshot,
                  available: true,
                  source: "ACTIVE_SIMULATOR_SESSION",
                  savedAt: null,
                }
              : null
          );
        }),

        CURRENT_POSITION: {
          marketMode: market?.marketMode ?? null,
          balance: position.balance ?? null,
          marginUsed: position.marginUsed ?? null,
          selectedCoin: market?.selectedCoin ?? null,
          selectedTimeframe: market?.selectedTimeframe ?? null,
          currentPrice: market?.currentPrice ?? null,
          positions: position.positions ?? null,
          spotPositionFacts: position.spotPositionFacts ?? null,
          spotOrderPreview,
          futuresPositions: position.futuresPositions ?? null,
          globalFuturesPendingOrders:
            market?.marketMode === "GLOBAL_FUTURES"
              ? position.globalFuturesPendingOrders ?? []
              : undefined,
          globalFuturesRecentHistory:
            market?.marketMode === "GLOBAL_FUTURES"
              ? position.globalFuturesRecentHistory ?? []
              : undefined,
          quoteCurrency:
            market?.marketMode === "GLOBAL_FUTURES"
              ? "USDC"
              : "USD",
          futuresPositionManagement:
            position.futuresPositionManagement ?? null,
          stockPositions: position.stockPositions ?? null,
          stockAveragePrices: position.stockAveragePrices ?? null,
          stockPrices: position.stockPrices ?? null,
          stockExecution:
            market?.marketMode === "STOCKS"
              ? normalizeStockExecutionContext(
                  market.stockExecutionContext
                )
              : undefined,
        },
      };
    }

    const development = body.traderDevelopmentContext;

    if (
      development !== undefined &&
      (
        !development ||
        typeof development !== "object" ||
        Array.isArray(development) ||
        JSON.stringify(development).length > 200000 ||
        (
          development.personalizedReviewFacts != null &&
          (
            !Array.isArray(development.personalizedReviewFacts) ||
            development.personalizedReviewFacts.length > 50
          )
        )
      )
    ) {
      return Response.json(
        { error: "Invalid trader development context" },
        { status: 400 }
      );
    }

    const now = new Date();

    const usage = await checkGabyCostAllowance(userId);

    if (!usage.allowed) {
      return Response.json({
        answer:
          "You've used your free Gaby allowance. Upgrade to TradeNestX Pro to continue using Gaby.",
        upgradeRequired: true,
      });
    }

    const requestGate = await acquireGabyRequest(userId);

    if (!requestGate.allowed) {
      console.log("[Gaby Request Protection]", {
        reason: requestGate.reason,
        retryAfterSeconds: requestGate.retryAfterSeconds,
      });

      return Response.json({
        answer:
          requestGate.reason === "ACTIVE"
            ? "I'm still processing your previous request. Please wait until it finishes."
            : "You're sending requests too quickly. Please try again shortly.",
        rateLimited: true,
        retryAfterSeconds: requestGate.retryAfterSeconds,
      });
    }

    requestLease = {
      userId,
      leaseId: requestGate.leaseId,
    };

    const paidUser = usage.isPaid;

    if (!paidUser) {
      enableGabyFreeAllowance(
        userId,
        usage.remaining ?? 0
      );
    }

    const websiteTopic = websitePage
      ? await classifyGabyTopic(
          messages[messages.length - 1].content,
          messages.slice(0, -1)
        )
      : null;

    if (websiteTopic === "OFF_TOPIC") {
      return Response.json({ answer: OFF_TOPIC_REDIRECT });
    }

    const supportOnly =
      websitePage === "SUPPORT" && websiteTopic === "SUPPORT";

    const verifiedFounder = isCommunityFounder(userId);

    const clerkUser = verifiedFounder
      ? null
      : await currentUser();

    const profileName =
      clerkUser?.id === userId
        ? clerkUser.firstName ||
          clerkUser.username ||
          null
        : null;

    const userContext = {
      displayName: verifiedFounder
        ? "Fernando Perez"
        : profileName,
      verifiedFounder,
      hasProAccess: paidUser,
    };

    const getTradeReviewsSnapshot = deferGabyContext(async () => {
      const snapshot = await loadTraderReviewSnapshot(userId);

      console.log("[Gaby Trade Review Retrieval]", {
        documents: snapshot.size,
      });

      return snapshot;
    });

    const retrieved: {
      report: ReturnType<typeof buildTraderDevelopmentReportFromSnapshot> | null;
      reviews: ReturnType<typeof getReviewedTrades> | null;
    } = {
      report: null,
      reviews: null,
    };

    const existingMemory = paidUser && websitePage !== "SUPPORT"
      ? await getGabyLongTermMemory(userId).catch((error) => {
          console.error("Gaby memory retrieval failed:", error);
          return null;
        })
      : null;

    availableContext = {
      ...availableContext,

      LEARNING_PROGRESS: deferGabyContext(() =>
        loadGabyBasicLearningProgress(userId)
      ),

      DAILY_MARKET_BRIEF: deferGabyContext(async () => {
        const report = await getDailyMarketBrief();

        return report
          ? {
              status:
                report.date === now.toISOString().slice(0, 10)
                  ? "TODAY"
                  : "PREVIOUS_REPORT",
              report,
            }
          : null;
      }),

      ...(paidUser
        ? {
            SAVED_CONVERSATIONS: deferSavedConversations(userId),

            PERSONALIZED_TRADE_REVIEWS: deferGabyContext(async () => {
              retrieved.reviews = getReviewedTrades(
  await getTradeReviewsSnapshot()
);

              return {
                totalReviewedTrades:
                  retrieved.reviews.totalReviewedTrades,

                recentReviews: retrieved.reviews.recentReviews.map(
                  ({
                    engine: _engine,
                    savedChartTrade: _savedChartTrade,
                    ...facts
                  }) => facts
                ),
              };
            }),

            TRADER_DEVELOPMENT: deferGabyContext(async () => {
              retrieved.report =
                buildTraderDevelopmentReportFromSnapshot(
                  await getTradeReviewsSnapshot()
                );

              return {
                traderDevelopmentEngines:
                  body.traderDevelopmentContext?.traderDevelopmentEngines ?? null,

                traderReportFacts:
                  body.traderDevelopmentContext?.traderReportFacts ?? null,

                traderDevelopmentReport: retrieved.report,
              };
            }),
          }
        : {}),
    };

    if (existingMemory) {
      availableContext.LONG_TERM_MEMORY = existingMemory;
    }

    let timeZone: string | null = null;
    let localDateTime: string | null = null;

    if (
      typeof body.timeZone === "string" &&
      body.timeZone.length <= 100
    ) {
      try {
        localDateTime = now.toLocaleString("en-US", {
          timeZone: body.timeZone,
          dateStyle: "full",
          timeStyle: "long",
        });

        timeZone = body.timeZone;
      } catch {
        // Local time zone unavailable.
      }
    }

    const validatedEngineHighlights = market
      ? validateChartCommand(
          {
            action: "SHOW",
            target: "ENGINE_HIGHLIGHTS",
            targets: ["SUPPORT", "RESISTANCE", "TRENDLINE"],
            index: 0,
            count: 1,
          },
          market,
          false
        )
      : null;

    const availableEngineHighlights =
      validatedEngineHighlights &&
      "targets" in validatedEngineHighlights &&
      Array.isArray(validatedEngineHighlights.targets)
        ? validatedEngineHighlights.targets
        : market
          ? []
          : null;

    const runtimeChartState = market?.chartHighlightState;

    const chartAnnotationSummary = (() => {
      if (
        !Array.isArray(runtimeChartState?.engineHighlights) ||
        !Array.isArray(runtimeChartState?.dynamicDrawings)
      ) {
        return null;
      }

      const engineCountsByType: Record<string, number> = {};
      const dynamicCountsByRole: Record<string, number> = {};

      for (const highlight of runtimeChartState.engineHighlights) {
        const type = highlight?.type;

        if (
          type !== "SUPPORT" &&
          type !== "RESISTANCE" &&
          type !== "TRENDLINE" &&
          type !== "CANDLE" &&
          type !== "AREA" &&
          type !== "SCENARIO_ARROW"
        ) {
          continue;
        }

        engineCountsByType[type] =
          (engineCountsByType[type] ?? 0) + 1;
      }

      for (const highlight of runtimeChartState.dynamicDrawings) {
        if (
          highlight?.type !== "DYNAMIC" ||
          !highlight.drawing ||
          typeof highlight.drawing !== "object"
        ) {
          continue;
        }

        const role =
          highlight.drawing.role === "SUPPORT"
            ? "SUPPORT"
            : highlight.drawing.role === "RESISTANCE"
              ? "RESISTANCE"
              : "GENERAL";

        dynamicCountsByRole[role] =
          (dynamicCountsByRole[role] ?? 0) + 1;
      }

      return {
        engineCountsByType,
        dynamicCountsByRole,
      };
    })();

    const simulatorLayout: "MOBILE" | "DESKTOP" | null =
      !websitePage && market
        ? body.simulatorLayout === "MOBILE"
          ? "MOBILE"
          : body.simulatorLayout === "DESKTOP"
            ? "DESKTOP"
            : null
        : null;

    const currentNavigationChart =
      validateGabyChartDestination({
        action: "SET_CHART",
        target: "CHART",
        marketMode: market?.marketMode,
        symbol: market?.selectedCoin,
        timeframe: market?.selectedTimeframe,
      });

    const requestedReturnChart =
      market?.chartNavigationContext?.returnChart;

    const returnNavigationChart =
      validateGabyChartDestination({
        action: "SET_CHART",
        target: "CHART",
        marketMode: requestedReturnChart?.marketMode,
        symbol: requestedReturnChart?.symbol,
        timeframe: requestedReturnChart?.timeframe,
      });

    const simulatorTheme: "classic" | "black" | null =
      simulatorLayout === "MOBILE"
        ? "black"
        : simulatorLayout === "DESKTOP" &&
          (body.simulatorTheme === "classic" ||
            body.simulatorTheme === "black")
          ? body.simulatorTheme
          : null;

    const runtimeContext = {
      simulatorLayout,
      simulatorTheme,

      chartNavigation:
        !websitePage && market
          ? {
              currentChart: currentNavigationChart
                ? {
                    marketMode: currentNavigationChart.marketMode,
                    symbol: currentNavigationChart.symbol,
                    timeframe: currentNavigationChart.timeframe,
                  }
                : null,

              returnChart: returnNavigationChart
                ? {
                    marketMode: returnNavigationChart.marketMode,
                    symbol: returnNavigationChart.symbol,
                    timeframe: returnNavigationChart.timeframe,
                  }
                : null,

              chartReady:
                market.chartNavigationContext?.chartReady === true,
            }
          : null,

      chartAnnotationSummary,
      availableEngineHighlights,
      utcDateTime: now.toISOString(),
      timeZone,
      localDateTime,
      previousActionFeedback: normalizeGabyActionFeedback(
        body.previousActionFeedback
      ),
    };

    if (!market && !websitePage) {
      const answer = await converseWithGaby(
        messages,
        availableContext,
        runtimeContext,
        userContext
      );


      return Response.json({ answer });
    }

    const memoryEnabled =
      paidUser &&
      existingMemory !== null &&
      (
        websitePage === "LEARN" ||
        (!websitePage && body.memoryProcessingEnabled === true)
      ) &&
      body.expectedUserId === userId;

    if (websitePage) {
      console.log("[Gaby V2 Website]", {
        page: websitePage,
        memoryEnabled,
        supportOnly,
      });
    } else {
      console.log("[Gaby Info Panel State]", {
        open: infoPanelState?.open ?? null,
        type: infoPanelState?.type ?? null,
      });
    }

    const getWebsiteAccountSnapshot = deferGabyContext(() =>
      loadGabyWebsiteAccountSnapshot(
        userId,
        body.websiteAccountSnapshot
      )
    );

    const result = websitePage
      ? {
          ...(await converseWithWebsiteGaby(
            messages,
            {
              page: websitePage,
              lesson: getGabyWebsiteLesson(websitePage, body.lesson),
              memoryEnabled,
            },
            supportOnly
              ? undefined
              : {
                  MARKET_SCAN: deferGabyContext(
                    readGabySpotDailyScan
                  ),

                  STOCK_MARKET_SCAN: deferGabyContext(
                    readGabyStockDailyScan
                  ),

                  MARKET_DATA: createGabyMarketDataLoader({
                    marketMode: null,
                    symbol: null,
                  }),

                  DAILY_MARKET_BRIEF:
                    availableContext.DAILY_MARKET_BRIEF,

                  LEARNING_PROGRESS:
                    availableContext.LEARNING_PROGRESS,

                  ...(paidUser
                    ? {
                        CURRENT_POSITION:
                          getWebsiteAccountSnapshot,

                        PORTFOLIO_VALUATION:
                          deferGabyContext(async () =>
                            loadGabyPortfolioValuation(
                              await getWebsiteAccountSnapshot()
                            )
                          ),
                      }
                    : {}),

                  ...(websitePage === "LEARN" && paidUser
                    ? {
                        SAVED_CONVERSATIONS:
                          availableContext.SAVED_CONVERSATIONS,

                        PERSONALIZED_TRADE_REVIEWS:
                          availableContext.PERSONALIZED_TRADE_REVIEWS,

                        TRADER_DEVELOPMENT:
                          availableContext.TRADER_DEVELOPMENT,
                      }
                    : {}),

                  ...(existingMemory
                    ? { LONG_TERM_MEMORY: existingMemory }
                    : {}),
                },
            runtimeContext,
            userContext
          )),
          chartCommand: null,
          panelCommand: null,
          themeCommand: null,
        }
      : await converseWithSimulatorGaby(
          messages,
          availableContext,
          runtimeContext,
          memoryEnabled,
          userContext,
          infoPanelState
        );

    const actionFeedback: GabyActionFeedback[] = [];

    let memoryAction = noMemory;
    let memoryProcessed = false;
    let updatedLongTermMemory = existingMemory;

    if (memoryEnabled && existingMemory) {
      try {
        const validatedAction = validateGabyMemoryAction(
          result.memoryAction,
          existingMemory
        );

        if (validatedAction.action !== "NONE") {
          const committed = await commitGabyMemoryAction(
            userId,
            validatedAction
          );

          memoryAction = committed.memoryAction;
          updatedLongTermMemory = committed.longTermMemory;
        }

        memoryProcessed = true;
      } catch (error) {
        console.error(
          "Gaby V2 memory processing failed:",
          error
        );
      }
    }

    const requestedMemoryAction = getGabyRequestedAction(
      result.memoryAction
    );

    if (requestedMemoryAction) {
      actionFeedback.push({
        capability: "MEMORY",
        action: requestedMemoryAction,
        status:
          !memoryEnabled || !existingMemory
            ? "UNAVAILABLE"
            : !memoryProcessed
              ? "FAILED"
              : memoryAction.action !== "NONE"
                ? "COMMITTED"
                : "NOT_APPLIED",
      });
    }

    if (websitePage) {
      let answer = result.answer;

      if (memoryAction.explicitRequest === true) {
        if (memoryAction.action === "ADD") {
          answer += "\n\nI'll remember that.";
        } else if (memoryAction.action === "UPDATE") {
          answer += "\n\nI've updated what I remember.";
        } else if (memoryAction.action === "REMOVE") {
          answer += "\n\nI've removed that from my memory.";
        }
      }


      return Response.json({ answer, actionFeedback });
    }

    const requestedThemeAction = getGabyRequestedAction(
      result.themeCommand
    );

    const themeCommand =
      simulatorLayout === "DESKTOP"
        ? validateGabyThemeCommand(result.themeCommand)
        : null;

    if (requestedThemeAction) {
      actionFeedback.push({
        capability: "THEME",
        action: requestedThemeAction,
        status:
          simulatorLayout !== "DESKTOP"
            ? "UNAVAILABLE"
            : themeCommand
              ? "VALIDATED"
              : "REJECTED",
      });
    }

    const chartCommand = validateChartCommand(
      result.chartCommand,
      market
    );

    const requestedChartAction = getGabyRequestedAction(
      result.chartCommand
    );

    if (requestedChartAction) {
      actionFeedback.push({
        capability: "CHART",
        action: requestedChartAction,
        status: chartCommand ? "VALIDATED" : "REJECTED",
        ...(requestedChartAction === "DRAW"
          ? {
              requestedCount:
                getGabyDrawingCount(result.chartCommand) ?? 0,
              validatedCount:
                getGabyDrawingCount(chartCommand) ?? 0,
            }
          : {}),
      });
    }

    console.log("[Gaby V2 Chart Command]", {
      requested: result.chartCommand,
      validated: chartCommand,
    });

    const requestedPanel = result.panelCommand;

    const reportRequestContent =
      requestedPanel && typeof requestedPanel === "object"
        ? (
            "content" in requestedPanel
              ? requestedPanel.content ?? requestedPanel
              : requestedPanel
          )
        : null;

    const isTraderReportRequest =
      requestedPanel &&
      typeof requestedPanel === "object" &&
      "action" in requestedPanel &&
      requestedPanel.action === "SHOW" &&
      reportRequestContent &&
      typeof reportRequestContent === "object" &&
      "type" in reportRequestContent &&
      reportRequestContent.type === "TRADER_REPORT";

    if (isTraderReportRequest) {
      const alreadyRetrieved = Boolean(retrieved.report);

      if (
        paidUser &&
        availableContext?.TRADER_DEVELOPMENT &&
        !retrieved.report
      ) {
        try {
          retrieved.report =
            buildTraderDevelopmentReportFromSnapshot(
              await getTradeReviewsSnapshot()
            );
        } catch (error) {
          console.error(
            "[Gaby Trader Report Verification] Failed:",
            error
          );
        }
      }

      console.log("[Gaby Trader Report Verification]", {
        alreadyRetrieved,
        verifiedTradeCount:
          retrieved.report?.developmentReport?.totalTrades ?? 0,
        paidAccess: paidUser,
      });
    }

    const validatedPanelCommand = await validatePanelCommand(
      result.panelCommand,
      paidUser && Boolean(retrieved.report?.developmentReport),
      retrieved.reviews?.recentReviews ?? [],
      availableContext?.MARKET_DATA
    );

    const requestedPanelAction =
      requestedPanel &&
      typeof requestedPanel === "object" &&
      "action" in requestedPanel
        ? requestedPanel.action
        : null;

    const autoClosePanel =
      infoPanelState?.open === true &&
      !validatedPanelCommand &&
      !requestedThemeAction;

    const panelCommand =
      validatedPanelCommand ??
      (autoClosePanel ? { action: "CLOSE" } : null);

    const requestedPanelFeedback = getGabyRequestedAction(
      result.panelCommand
    );

    if (requestedPanelFeedback) {
      actionFeedback.push({
        capability: "INFO_PANEL",
        action: requestedPanelFeedback,
        status: validatedPanelCommand ? "VALIDATED" : "REJECTED",
      });
    }

    if (autoClosePanel) {
      actionFeedback.push({
        capability: "INFO_PANEL",
        action: "CLOSE",
        status: "SYSTEM_REQUESTED",
      });
    }

    const requestedPanelContent =
      requestedPanel && typeof requestedPanel === "object"
        ? ("content" in requestedPanel
            ? requestedPanel.content ?? requestedPanel
            : requestedPanel)
        : null;

    const requestedPanelType =
      requestedPanelContent &&
      typeof requestedPanelContent === "object" &&
      "type" in requestedPanelContent &&
      typeof requestedPanelContent.type === "string"
        ? requestedPanelContent.type.slice(0, 60)
        : null;

    console.log("[Gaby V2 Panel Command]", {
      requested: requestedPanelAction,
      requestedType: requestedPanelType,
      previousType: infoPanelState?.type ?? null,
      validated: panelCommand?.action ?? null,
      rejected:
        requestedPanelAction === "SHOW" &&
        !validatedPanelCommand,
      autoClosed: autoClosePanel,
      answerCharacters: result.answer.length,
    });

    const response = Response.json({
      answer: result.answer,

      memoryProcessed,
      memoryAction,
      longTermMemory: memoryProcessed
        ? updatedLongTermMemory
        : null,

      chartCommand,
      panelCommand,
      themeCommand,
      actionFeedback,
    });


    return response;

  } catch (error) {
    if (error instanceof GabyAllowanceError) {
      if (error.reason === "CONCURRENT") {
        return Response.json({
          answer:
            "Your available Gaby allowance is currently being processed. Please try again shortly.",
        });
      }

      return Response.json({
        answer:
          "Your remaining free Gaby allowance is not enough for this request. Try a shorter conversation or upgrade to TradeNestX Pro.",
        upgradeRequired: true,
      });
    }

    console.error("Gaby simulator failed:", error);

    return Response.json(
      { error: "Gaby simulator failed" },
      { status: 500 }
    );
  } finally {
    if (requestLease) {
      try {
        const lease = requestLease;

        await releaseGabyRequest(
          lease.userId,
          lease.leaseId
        );
      } catch (error) {
        console.error(
          "Gaby request protection release failed:",
          error
        );
      }
    }
  }
}