"use client";

import {
  useEffect,
  type Dispatch,
  type SetStateAction,
} from "react";

import type { AssetSymbol } from "../types/simulator";

import type {
  useCoinbaseFuturesRiskData,
} from "./useCoinbaseFuturesRiskData";

type SpotPositionManagement = Partial<
      Record<
        AssetSymbol,
{
  openedAt: string;
  tradeContext?: any;

  highestUnrealizedPnl: number;
  lowestUnrealizedPnl: number;

  highestUnrealizedPercent: number;
  lowestUnrealizedPercent: number;
}
      >
    >;

type FuturesPositionManagement = Record<
      string,
{
  openedAt: string;

  highestUnrealizedPnl: number;
  lowestUnrealizedPnl: number;

  highestUnrealizedPercent: number;
  lowestUnrealizedPercent: number;

  maintenanceMargin?: number;
  marginBalance?: number;
  marginRatio?: number;

  marginHealth?: number;
  marginHealthUpdatedAt?: number;
  marginHealthSource?: "LIVE" | "SNAPSHOT";

  marginStatus?:
    | "SAFE"
    | "CAUTION"
    | "MARGIN_CALL"
    | "LIQUIDATION_DANGER";
}
    >;

type RiskData = ReturnType<typeof useCoinbaseFuturesRiskData>;

type PositionMonitoringOptions = {
  positions: Record<AssetSymbol, number>;
  prices: Partial<Record<AssetSymbol, number>>;
  averagePrices: Record<AssetSymbol, number>;

  futuresPositions: any[];

  marketMode:
    | "SPOT"
    | "STOCKS"
    | "FUTURES"
    | "COINBASE_FUTURES"
    | "GLOBAL_FUTURES";

  coinbaseMarginSnapshot: RiskData["coinbaseMarginSnapshot"];

  coinbaseLiveRiskQuotes: RiskData["coinbaseLiveRiskQuotes"];

  getCoinbaseFuturesRiskQuote: RiskData["getCoinbaseFuturesRiskQuote"];

  setSpotPositionManagement: Dispatch<
    SetStateAction<SpotPositionManagement>
  >;

  setFuturesPositionManagement: Dispatch<
    SetStateAction<FuturesPositionManagement>
  >;
};

export function usePositionMonitoring({
  positions,
  prices,
  averagePrices,
  futuresPositions,
  marketMode,
  coinbaseMarginSnapshot,
  coinbaseLiveRiskQuotes,
  getCoinbaseFuturesRiskQuote,
  setSpotPositionManagement,
  setFuturesPositionManagement,
}: PositionMonitoringOptions) {

useEffect(() => {
  setSpotPositionManagement((prev) => {
    let changed = false;
    const updated = { ...prev };

    Object.entries(positions).forEach(([coin, qty]) => {
      const asset = coin as AssetSymbol;
      const quantity = Number(qty);

      if (quantity <= 0) return;

      const current = prices[asset];
      const avgEntry = averagePrices[asset];
      const management = updated[asset];

      if (!current || !avgEntry || !management) return;

      const unrealizedPnl =
        (current - avgEntry) * quantity;

      const positionValue =
        avgEntry * quantity;

      const unrealizedPercent =
        positionValue > 0
          ? (unrealizedPnl / positionValue) * 100
          : 0;

      const nextHighestPnl = Math.max(
        management.highestUnrealizedPnl,
        unrealizedPnl
      );

      const nextLowestPnl = Math.min(
        management.lowestUnrealizedPnl,
        unrealizedPnl
      );

      const nextHighestPercent = Math.max(
        management.highestUnrealizedPercent,
        unrealizedPercent
      );

      const nextLowestPercent = Math.min(
        management.lowestUnrealizedPercent,
        unrealizedPercent
      );

      if (
        nextHighestPnl !== management.highestUnrealizedPnl ||
        nextLowestPnl !== management.lowestUnrealizedPnl ||
        nextHighestPercent !== management.highestUnrealizedPercent ||
        nextLowestPercent !== management.lowestUnrealizedPercent
      ) {
        changed = true;

        updated[asset] = {
          ...management,
          highestUnrealizedPnl: nextHighestPnl,
          lowestUnrealizedPnl: nextLowestPnl,
          highestUnrealizedPercent: nextHighestPercent,
          lowestUnrealizedPercent: nextLowestPercent,
        };
      }
    });

    return changed ? updated : prev;
  });
}, [prices, positions, averagePrices]);

useEffect(() => {

  setFuturesPositionManagement((prev) => {
    let changed = false;
    const updated = { ...prev };

futuresPositions.forEach((position) => {
  if (!position.id) return;

  const positionMarketMode = position.marketMode ?? "FUTURES";
  if (positionMarketMode !== marketMode) return;

  const isUSFuturesPosition =
    positionMarketMode === "COINBASE_FUTURES";

      const management = updated[position.id];

      if (!management) return;

      const riskQuote = isUSFuturesPosition
        ? getCoinbaseFuturesRiskQuote(
            position.coin as AssetSymbol,
            Date.parse(management.openedAt)
          )
        : null;

      const current = isUSFuturesPosition
        ? riskQuote?.price
        : prices[position.coin as AssetSymbol];

      if (!current) return;

      if (isUSFuturesPosition) {
        if (
          !riskQuote ||
          !Number.isFinite(current) ||
          current <= 0 ||
          !Number.isFinite(position.margin) ||
          position.margin < 0 ||
          !Number.isFinite(position.positionSize) ||
          position.positionSize <= 0 ||
          !Number.isFinite(position.entryPrice) ||
          position.entryPrice <= 0 ||
          !Number.isFinite(position.quantity) ||
          position.quantity <= 0 ||
          (position.side !== "LONG" &&
            position.side !== "SHORT")
        ) {
          return;
        }


      }

      const unrealizedPnl =
        position.side === "LONG"
          ? (current - position.entryPrice) * position.quantity
          : (position.entryPrice - current) * position.quantity;

const maintenanceMarginRate = 0.005;

const maintenanceMargin =
  position.positionSize * maintenanceMarginRate;

const marginBalance =
  position.margin + unrealizedPnl;

const marginRatio =
  marginBalance > 0
    ? (maintenanceMargin / marginBalance) * 100
    : 100;

const marginHealth =
  isUSFuturesPosition && position.margin <= 0
    ? 0
    : Math.max(
    0,
    Math.min(
      100,
      (marginBalance / position.margin) * 100
    )
  );

let marginStatus:
  | "SAFE"
  | "CAUTION"
  | "MARGIN_CALL"
  | "LIQUIDATION_DANGER" = "SAFE";

if (marginHealth <= 10) {
  marginStatus = "LIQUIDATION_DANGER";
} else if (marginHealth <= 25) {
  marginStatus = "MARGIN_CALL";
} else if (marginHealth <= 50) {
  marginStatus = "CAUTION";
}

if (
  isUSFuturesPosition &&
  position.marginCall === true &&
  marginStatus !== "LIQUIDATION_DANGER"
) {
  marginStatus = "MARGIN_CALL";
}

      const unrealizedPercent =
        position.entryPrice > 0
          ? position.side === "LONG"
            ? ((current - position.entryPrice) / position.entryPrice) * 100
            : ((position.entryPrice - current) / position.entryPrice) * 100
          : 0;

      const nextHighestPnl = Math.max(
        management.highestUnrealizedPnl,
        unrealizedPnl
      );

      const nextLowestPnl = Math.min(
        management.lowestUnrealizedPnl,
        unrealizedPnl
      );

      const nextHighestPercent = Math.max(
        management.highestUnrealizedPercent,
        unrealizedPercent
      );

      const nextLowestPercent = Math.min(
        management.lowestUnrealizedPercent,
        unrealizedPercent
      );

      if (
        nextHighestPnl !== management.highestUnrealizedPnl ||
        nextLowestPnl !== management.lowestUnrealizedPnl ||
        nextHighestPercent !== management.highestUnrealizedPercent ||
        nextLowestPercent !== management.lowestUnrealizedPercent ||
        (
          isUSFuturesPosition &&
          (
            !Object.is(
              maintenanceMargin,
              management.maintenanceMargin
            ) ||
            !Object.is(
              marginBalance,
              management.marginBalance
            ) ||
            !Object.is(
              marginRatio,
              management.marginRatio
            ) ||
            !Object.is(
              marginHealth,
              management.marginHealth
            ) ||
            marginStatus !== management.marginStatus ||
            management.marginHealthUpdatedAt !==
              riskQuote?.receivedAt ||
            management.marginHealthSource !==
              riskQuote?.source
          )
        )
      ) {
        changed = true;

updated[position.id] = {
  ...management,

  highestUnrealizedPnl: nextHighestPnl,
  lowestUnrealizedPnl: nextLowestPnl,

  highestUnrealizedPercent: nextHighestPercent,
  lowestUnrealizedPercent: nextLowestPercent,

maintenanceMargin,
marginBalance,
marginRatio,
marginHealth,
marginStatus,

...(isUSFuturesPosition
  ? {
      marginHealthUpdatedAt: riskQuote?.receivedAt,
      marginHealthSource: riskQuote?.source,
    }
  : {}),

};

      }
    });

    return changed ? updated : prev;
  });
}, [prices, futuresPositions, coinbaseMarginSnapshot, coinbaseLiveRiskQuotes]);
}
