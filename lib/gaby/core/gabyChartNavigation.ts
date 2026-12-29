import { WATCHLIST } from "@/app/simulator/data/watchlist";
import { STOCK_WATCHLIST } from "@/app/simulator/data/stockWatchlist";
import { COINBASE_FUTURES_PRODUCT_IDS } from "@/app/simulator/data/coinbaseFutures";
import { GLOBAL_FUTURES_SYMBOLS } from "@/lib/market/globalFuturesAssets";

export const GABY_CHART_TIMEFRAMES = [
  "1M", "5M", "15M", "30M",
  "1H", "2H", "4H", "6H",
  "1D", "1W", "1MO",
] as const;

export type GabyChartTimeframe =
  typeof GABY_CHART_TIMEFRAMES[number];

export function isGabyChartTimeframeSupported(
  marketMode: unknown,
  timeframe: unknown
): timeframe is GabyChartTimeframe {
  if (
    marketMode !== "SPOT" &&
    marketMode !== "FUTURES" &&
    marketMode !== "COINBASE_FUTURES" &&
    marketMode !== "GLOBAL_FUTURES" &&
    marketMode !== "STOCKS"
  ) {
    return false;
  }

  if (!GABY_CHART_TIMEFRAMES.some(
    item => item === timeframe
  )) {
    return false;
  }

  if (
    marketMode === "STOCKS" &&
    (timeframe === "1W" || timeframe === "1MO")
  ) {
    return false;
  }

  return true;
}

export function validateGabyTimeframeCommand(
  value: unknown,
  marketMode: unknown
) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const command = value as Record<string, unknown>;

  if (
    command.action !== "SET_TIMEFRAME" ||
    command.target !== "TIMEFRAME" ||
    !isGabyChartTimeframeSupported(
      marketMode,
      command.timeframe
    )
  ) {
    return null;
  }

  const allowedTargets = [
    "SUPPORT",
    "RESISTANCE",
    "TRENDLINE",
  ] as const;

  type HighlightTarget = typeof allowedTargets[number];

  let targets: HighlightTarget[] | undefined;

  if (command.targets !== undefined) {
    if (
      !Array.isArray(command.targets) ||
      command.targets.length > 3 ||
      !command.targets.every(target =>
        allowedTargets.some(allowed => allowed === target)
      )
    ) {
      return null;
    }

    targets = Array.from(
      new Set(command.targets as HighlightTarget[])
    );
  }

  return {
    action: "SET_TIMEFRAME" as const,
    target: "TIMEFRAME" as const,
    timeframe: command.timeframe,
    ...(targets !== undefined ? { targets } : {}),
  };
}

export const GABY_CHART_MARKETS = [
  "SPOT",
  "COINBASE_FUTURES",
  "GLOBAL_FUTURES",
  "STOCKS",
] as const;

export type GabyChartMarketMode =
  typeof GABY_CHART_MARKETS[number];

export function isGabyChartMarketMode(
  value: unknown
): value is GabyChartMarketMode {
  return GABY_CHART_MARKETS.some(mode => mode === value);
}

export function isGabyChartSymbolSupported(
  marketMode: GabyChartMarketMode,
  symbol: string
): boolean {
  switch (marketMode) {
    case "STOCKS":
      return STOCK_WATCHLIST.some(
        item => item.symbol === symbol
      );

    case "COINBASE_FUTURES":
      return Object.prototype.hasOwnProperty.call(
        COINBASE_FUTURES_PRODUCT_IDS,
        symbol
      );

    case "GLOBAL_FUTURES":
      return GLOBAL_FUTURES_SYMBOLS.some(
        item => item === symbol
      );

    case "SPOT":
      return WATCHLIST.some(
        item => item.symbol === symbol
      );

    default:
      return false;
  }
}

export function validateGabyChartDestination(value: unknown) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const command = value as Record<string, unknown>;

  if (
    command.action !== "SET_CHART" ||
    command.target !== "CHART" ||
    !isGabyChartMarketMode(command.marketMode) ||
    typeof command.symbol !== "string"
  ) {
    return null;
  }

  const marketMode = command.marketMode;
  const symbol = command.symbol.trim().toUpperCase();

  if (!isGabyChartSymbolSupported(marketMode, symbol)) {
    return null;
  }

  const timeframeCommand = validateGabyTimeframeCommand(
    {
      action: "SET_TIMEFRAME",
      target: "TIMEFRAME",
      timeframe: command.timeframe,
      targets: command.targets,
    },
    marketMode
  );

  if (!timeframeCommand) return null;

  return {
    action: "SET_CHART" as const,
    target: "CHART" as const,
    marketMode,
    symbol,
    timeframe: timeframeCommand.timeframe,
    ...(timeframeCommand.targets !== undefined
      ? { targets: timeframeCommand.targets }
      : {}),
  };
}
