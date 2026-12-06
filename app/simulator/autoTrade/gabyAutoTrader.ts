import {
  COINBASE_FUTURES_CONTRACT_SIZES,
  buildCoinbaseFuturesPosition,
  getCoinbaseFuturesContractsFromNotional,
  getCoinbaseFuturesMarginDetails,
} from "../data/coinbaseFutures";

// ============================================================
// GABY AUTO TRADE V2 — DAILY SWING STRATEGY
// ============================================================

export type GabyAutoTradeAction =
  | "LONG"
  | "SHORT"
  | "NO_TRADE";

type AutoTradeCandle = {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
};

type AutoTradeZone = {
  low: number;
  high: number;
  strength: number;
};

type AutoTradeTimeframe = {
  candles: AutoTradeCandle[];
  supportLevels: AutoTradeZone[];
  resistanceLevels: AutoTradeZone[];
};

type AutoTradeDirection =
  | "BULLISH"
  | "BEARISH"
  | "NEUTRAL";

type AutoTradeSetup =
  | "SUPPORT_BOUNCE"
  | "RESISTANCE_BREAKOUT"
  | "RESISTANCE_REJECTION"
  | "SUPPORT_BREAKDOWN";

export type GabyAutoTradeDecision = {
  action: GabyAutoTradeAction;
  confidence: number;

  higherTimeframeTrend: string | null;
  higherTimeframeAlignment: boolean | null;

  entryPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;

  potentialGrossProfit: number | null;
  potentialNetProfit: number | null;
  potentialLoss: number | null;
  riskRewardRatio: number | null;

  riskPercent: number | null;

  reason: string;
};

// ============================================================
// CONFIG
// ============================================================

export const GABY_AUTO_TRADE_CONFIG = {
  enabled: true,
  startingBalance: 10_000,

  maxRiskPercent: 1,
  minRiskRewardRatio: 1.5,
  minNetReturnOnMarginPercent: 1,
  maxMarginPercent: 20,

  maxOpenPositions: 1,
  decisionIntervalMs: 60_000,
} as const;

// ============================================================
// MARKET INPUT
// ============================================================

export type GabyAutoTradeMarketInput = {
  mode: string;
  symbol: string;
  price: number;
  selectedLeverage: number;

  daily?: AutoTradeTimeframe;
  weekly?: AutoTradeTimeframe;
  monthly?: AutoTradeTimeframe;

  // Existing runner compatibility.
  previousCompletedCandle?: AutoTradeCandle | null;
  latestCompletedCandle?: AutoTradeCandle | null;

  previousSupportLevels?: AutoTradeZone[];
  previousResistanceLevels?: AutoTradeZone[];

  marketIntelligence?: any;
  multiTimeframeAnalysis?: any;
  movingAverageAnalysis?: any;
  structureAnalysis?: any;
  priceLocation?: any;
  entryQuality?: any;

  higherTimeframeStructures?: Record<
    string,
    {
      support: any;
      resistance: any;
      supportLevels?: AutoTradeZone[];
      resistanceLevels?: AutoTradeZone[];
    }
  >;

  dailyDirection?: string;
  dailyMAExtension?: string;
  dailyMoveCondition?: string;
};

// ============================================================
// MOVING AVERAGE PROJECTION
// ============================================================

function calculateAutoTradeMA(
  candles: AutoTradeCandle[],
  period: number,
  nextClose: number
) {
  if (candles.length < period) {
    return null;
  }

  const recent = candles.slice(-period);

  const current =
    recent.reduce(
      (sum, candle) => sum + candle.close,
      0
    ) / period;

  const outgoingClose = recent[0].close;

  const projected =
    current +
    (nextClose - outgoingClose) / period;

  const previous =
    candles.length > period
      ? candles
          .slice(-(period + 1), -1)
          .reduce(
            (sum, candle) => sum + candle.close,
            0
          ) / period
      : null;

  return {
    period,
    current,
    projected,

    slope:
      previous !== null
        ? current - previous
        : null,

    projectedSlope:
      projected - current,

    distancePercent:
      ((nextClose - current) / current) * 100,

    projectedDistancePercent:
      ((nextClose - projected) / projected) * 100,

    flatClose: outgoingClose,
  };
}

function getAutoTradeMAAnalysis(
  candles: AutoTradeCandle[],
  price: number
) {
  return {
    ma7: calculateAutoTradeMA(candles, 7, price),
    ma25: calculateAutoTradeMA(candles, 25, price),
    ma99: calculateAutoTradeMA(candles, 99, price),
  };
}

function getAutoTradeDirection(
  analysis: ReturnType<typeof getAutoTradeMAAnalysis>
): AutoTradeDirection {
  const { ma7, ma25, ma99 } = analysis;

  if (!ma7 || !ma25) {
    return "NEUTRAL";
  }

  if (
    ma7.current > ma25.current &&
    ma7.projected > ma25.projected &&
    ma7.projectedSlope > 0 &&
    (!ma99 || ma25.current >= ma99.current)
  ) {
    return "BULLISH";
  }

  if (
    ma7.current < ma25.current &&
    ma7.projected < ma25.projected &&
    ma7.projectedSlope < 0 &&
    (!ma99 || ma25.current <= ma99.current)
  ) {
    return "BEARISH";
  }

  return "NEUTRAL";
}

// ============================================================
// DAILY VOLATILITY
// ============================================================

function getAverageDailyRange(
  candles: AutoTradeCandle[],
  period = 14
): number {
  if (candles.length < period + 1) {
    return 0;
  }

  const recent = candles.slice(-(period + 1));

  let totalRange = 0;

  for (let i = 1; i < recent.length; i++) {
    const candle = recent[i];
    const previous = recent[i - 1];

    totalRange += Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - previous.close),
      Math.abs(candle.low - previous.close)
    );
  }

  return totalRange / period;
}

// ============================================================
// SUPPORT AND RESISTANCE REACTIONS
// ============================================================

function getStructuralReaction(
  previous: AutoTradeCandle,
  latest: AutoTradeCandle,
  supportLevels: AutoTradeZone[],
  resistanceLevels: AutoTradeZone[],
  tolerance: number
): {
  setup: AutoTradeSetup;
  zone: AutoTradeZone;
} | null {
  const bullishCandle =
    latest.close > latest.open &&
    latest.close > previous.close;

  const bearishCandle =
    latest.close < latest.open &&
    latest.close < previous.close;

  const breakout = resistanceLevels
    .filter(
      (zone) =>
        previous.close <= zone.high &&
        latest.close > zone.high &&
        bullishCandle
    )
    .sort((a, b) => b.high - a.high)[0];

  if (breakout) {
    return {
      setup: "RESISTANCE_BREAKOUT",
      zone: breakout,
    };
  }

  const breakdown = supportLevels
    .filter(
      (zone) =>
        previous.close >= zone.low &&
        latest.close < zone.low &&
        bearishCandle
    )
    .sort((a, b) => a.low - b.low)[0];

  if (breakdown) {
    return {
      setup: "SUPPORT_BREAKDOWN",
      zone: breakdown,
    };
  }

  const bounce = supportLevels
    .filter(
      (zone) =>
        previous.close >= zone.low &&
        latest.low <= zone.high + tolerance &&
        latest.low >= zone.low - tolerance &&
        latest.close > zone.high &&
        bullishCandle
    )
    .sort((a, b) => b.high - a.high)[0];

  if (bounce) {
    return {
      setup: "SUPPORT_BOUNCE",
      zone: bounce,
    };
  }

  const rejection = resistanceLevels
    .filter(
      (zone) =>
        previous.close <= zone.high &&
        latest.high >= zone.low - tolerance &&
        latest.high <= zone.high + tolerance &&
        latest.close < zone.low &&
        bearishCandle
    )
    .sort((a, b) => a.low - b.low)[0];

  if (rejection) {
    return {
      setup: "RESISTANCE_REJECTION",
      zone: rejection,
    };
  }

  return null;
}

// ============================================================
// HIGHER TIMEFRAME STRUCTURAL CONTEXT
// ============================================================

function hasHigherTimeframeZone(
  zone: AutoTradeZone,
  higherZones: AutoTradeZone[],
  tolerance: number
): boolean {
  return higherZones.some(
    (level) =>
      zone.low <= level.high + tolerance &&
      zone.high >= level.low - tolerance
  );
}

// ============================================================
// SCANNER COMPATIBILITY
// ============================================================

export function getAutoTradeEntryQuality(
  market: any,
  currentPrice: number
): "EXCELLENT" | "GOOD" | "NEUTRAL" | "POOR" {
  const support = market?.nearestSupport;
  const resistance = market?.nearestResistance;

  const tolerance = currentPrice * 0.003;

  const nearSupport =
    support &&
    currentPrice >= support.low - tolerance &&
    currentPrice <= support.high + tolerance;

  const nearResistance =
    resistance &&
    currentPrice >= resistance.low - tolerance &&
    currentPrice <= resistance.high + tolerance;

  if (
    (market?.direction === "BULLISH" && nearSupport) ||
    (market?.direction === "BEARISH" && nearResistance)
  ) {
    return "EXCELLENT";
  }

  if (
    market?.direction === "BULLISH" ||
    market?.direction === "BEARISH"
  ) {
    return "GOOD";
  }

  return "NEUTRAL";
}

// ============================================================
// NO TRADE
// ============================================================

function buildNoTradeDecision(
  reason: string
): GabyAutoTradeDecision {
  return {
    action: "NO_TRADE",
    confidence: 0,

    higherTimeframeTrend: null,
    higherTimeframeAlignment: null,

    entryPrice: null,
    stopLoss: null,
    takeProfit: null,

    potentialGrossProfit: null,
    potentialNetProfit: null,
    potentialLoss: null,
    riskRewardRatio: null,

    riskPercent: null,

    reason,
  };
}

// ============================================================
// AUTOTRADE V2 DECISION
// ============================================================

export function buildGabyAutoTradeDecision(
  market: GabyAutoTradeMarketInput
): GabyAutoTradeDecision {
  const { daily, weekly, monthly, price } = market;

  if (
    !daily ||
    !weekly ||
    !monthly ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return buildNoTradeDecision(
      "Daily, weekly and monthly market data required."
    );
  }

  if (
    daily.candles.length < 99 ||
    weekly.candles.length < 25 ||
    monthly.candles.length < 25
  ) {
    return buildNoTradeDecision(
      "Insufficient higher timeframe candle history."
    );
  }

  const latest =
    daily.candles[daily.candles.length - 1];

  const previous =
    daily.candles[daily.candles.length - 2];

  const averageRange =
    getAverageDailyRange(
      daily.candles.slice(0, -1)
    );

  if (averageRange <= 0) {
    return buildNoTradeDecision(
      "Unable to calculate daily volatility."
    );
  }

  const tolerance = averageRange * 0.15;

  const supportLevels = [
    ...daily.supportLevels,
    ...weekly.supportLevels,
    ...monthly.supportLevels,
  ];

  const resistanceLevels = [
    ...daily.resistanceLevels,
    ...weekly.resistanceLevels,
    ...monthly.resistanceLevels,
  ];

  const reaction = getStructuralReaction(
    previous,
    latest,
    supportLevels,
    resistanceLevels,
    tolerance
  );

  if (!reaction) {
    return buildNoTradeDecision(
      "No confirmed daily support or resistance reaction."
    );
  }

  const dailyMA =
    getAutoTradeMAAnalysis(daily.candles, price);

  const weeklyMA =
    getAutoTradeMAAnalysis(weekly.candles, price);

  const monthlyMA =
    getAutoTradeMAAnalysis(monthly.candles, price);

  const dailyDirection =
    getAutoTradeDirection(dailyMA);

  const weeklyDirection =
    getAutoTradeDirection(weeklyMA);

  const monthlyDirection =
    getAutoTradeDirection(monthlyMA);

  const isLong =
    reaction.setup === "SUPPORT_BOUNCE" ||
    reaction.setup === "RESISTANCE_BREAKOUT";

  const action: "LONG" | "SHORT" =
    isLong ? "LONG" : "SHORT";

  const expectedDirection =
    isLong ? "BULLISH" : "BEARISH";

  const opposingDirection =
    isLong ? "BEARISH" : "BULLISH";

  const higherTimeframeAlignment =
    weeklyDirection === expectedDirection &&
    monthlyDirection !== opposingDirection ||
    monthlyDirection === expectedDirection &&
    weeklyDirection !== opposingDirection;

  const counterTrend =
    dailyDirection === opposingDirection ||
    weeklyDirection === opposingDirection ||
    monthlyDirection === opposingDirection;

  const ma7 = dailyMA.ma7;
  const ma25 = dailyMA.ma25;
  const ma99 = dailyMA.ma99;

  if (!ma7 || !ma25 || !ma99) {
    return buildNoTradeDecision(
      "Daily moving averages unavailable."
    );
  }

  // Prevent chasing price far beyond its moving averages.

  const overextended =
    isLong
      ? price - ma7.projected > averageRange * 2 &&
        price > ma25.projected
      : ma7.projected - price > averageRange * 2 &&
        price < ma25.projected;

  if (overextended) {
    return buildNoTradeDecision(
      "Price is overextended from projected daily moving averages."
    );
  }

  // Countertrend trades require higher timeframe structure
  // and evidence that price is recovering toward MA7.

  if (counterTrend) {
    const higherZones = isLong
      ? [
          ...weekly.supportLevels,
          ...monthly.supportLevels,
        ]
      : [
          ...weekly.resistanceLevels,
          ...monthly.resistanceLevels,
        ];

    const structuralConfirmation =
      hasHigherTimeframeZone(
        reaction.zone,
        higherZones,
        tolerance
      );

    const validCounterTrendReaction =
      isLong
        ? reaction.setup === "SUPPORT_BOUNCE"
        : reaction.setup === "RESISTANCE_REJECTION";

    const previousDistance =
      Math.abs(previous.close - ma7.current);

    const currentDistance =
      Math.abs(price - ma7.projected);

    const recoveringTowardMA =
      currentDistance < previousDistance;

    if (
      !structuralConfirmation ||
      !validCounterTrendReaction ||
      !recoveringTowardMA
    ) {
      return buildNoTradeDecision(
        "Countertrend movement lacks structural or moving average confirmation."
      );
    }
  } else {
    if (
      !higherTimeframeAlignment ||
      dailyDirection !== expectedDirection
    ) {
      return buildNoTradeDecision(
        "Daily movement lacks weekly or monthly confirmation."
      );
    }
  }

  // Ensure price has not invalidated the daily reaction.

  if (
    (isLong && price <= reaction.zone.high) ||
    (!isLong && price >= reaction.zone.low)
  ) {
    return buildNoTradeDecision(
      "Price no longer confirms the daily structural reaction."
    );
  }

  // Stop loss beyond the structural invalidation level.

  const stopBuffer = averageRange * 0.15;

  const stopLoss = isLong
    ? Math.min(reaction.zone.low, latest.low) -
      stopBuffer
    : Math.max(reaction.zone.high, latest.high) +
      stopBuffer;

  if (
    stopLoss <= 0 ||
    (isLong && stopLoss >= price) ||
    (!isLong && stopLoss <= price)
  ) {
    return buildNoTradeDecision(
      "Invalid structural stop loss."
    );
  }

  // Use the nearest opposing structural level.
  // Do not skip nearby obstacles to force reward-to-risk.

  const targetCandidates = isLong
    ? resistanceLevels
        .filter((zone) => zone.high > price)
        .map((zone) => Math.max(price, zone.low))
    : supportLevels
        .filter((zone) => zone.low < price)
        .map((zone) => Math.min(price, zone.high));

  // Moving averages can become dynamic resistance
  // or support, particularly during countertrend trades.

  const movingAverageTargets = [
    dailyMA.ma7,
    dailyMA.ma25,
    dailyMA.ma99,
    weeklyMA.ma7,
    weeklyMA.ma25,
    weeklyMA.ma99,
    monthlyMA.ma7,
    monthlyMA.ma25,
    monthlyMA.ma99,
  ]
    .filter((ma) => ma !== null)
    .map((ma) => ma!.projected)
    .filter(
      (level) =>
        isLong ? level > price : level < price
    );

  if (counterTrend) {
    targetCandidates.push(...movingAverageTargets);
  }

  const takeProfit = isLong
    ? targetCandidates.sort((a, b) => a - b)[0]
    : targetCandidates.sort((a, b) => b - a)[0];

  if (
    takeProfit === undefined ||
    takeProfit <= 0
  ) {
    return buildNoTradeDecision(
      "No valid structural take profit available."
    );
  }

  const risk = Math.abs(price - stopLoss);

  const reward = isLong
    ? takeProfit - price
    : price - takeProfit;

  const riskRewardRatio = reward / risk;

  if (
    reward <= 0 ||
    riskRewardRatio <
      GABY_AUTO_TRADE_CONFIG.minRiskRewardRatio
  ) {
    return buildNoTradeDecision(
      "Insufficient reward before the next structural obstacle."
    );
  }

  const tradeContext = counterTrend
    ? isLong
      ? "BULLISH_RECOVERY"
      : "BEARISH_CORRECTION"
    : isLong
    ? "BULLISH_CONTINUATION"
    : "BEARISH_CONTINUATION";

  console.log("GABY AUTO TRADE V2:", {
    symbol: market.symbol,
    action,
    setup: reaction.setup,
    tradeContext,

    dailyDirection,
    weeklyDirection,
    monthlyDirection,

    dailyMA,
    weeklyMA,
    monthlyMA,

    averageRange,
    entryPrice: price,
    stopLoss,
    takeProfit,
    riskRewardRatio,
  });

  return {
    action,

    confidence:
      counterTrend ? 75 : 90,

    higherTimeframeTrend:
      `Weekly: ${weeklyDirection}, Monthly: ${monthlyDirection}`,

    higherTimeframeAlignment,

    entryPrice: price,
    stopLoss,
    takeProfit,

    potentialGrossProfit: null,
    potentialNetProfit: null,
    potentialLoss: null,

    riskRewardRatio,

    riskPercent: null,

    reason:
      `${tradeContext}: ${reaction.setup} confirmed on the daily chart with weekly and monthly structural context.`,
  };
}

// ============================================================
// PRE-TRADE ECONOMICS
// TradeNestX calculates the proposed trade before execution
// ============================================================

export type GabyAutoTradeEconomics = {
  positionSize: number;
  quantity: number;

  potentialGrossProfit: number;
  potentialNetProfit: number;
  potentialLoss: number;

  estimatedEntryFee: number;
  estimatedExitFee: number;
  estimatedTotalFees: number;

riskRewardRatio: number;
netRiskRewardRatio: number;
netReturnOnMarginPercent: number;
riskPercent: number;
};

export function calculateGabyAutoTradePriceEconomics(
  decision: GabyAutoTradeDecision
) {
  const {
    action,
    entryPrice,
    stopLoss,
    takeProfit,
  } = decision;

  if (
    action === "NO_TRADE" ||
    entryPrice === null ||
    stopLoss === null ||
    takeProfit === null
  ) {
    return null;
  }

  const potentialProfitPerUnit =
    action === "LONG"
      ? takeProfit - entryPrice
      : entryPrice - takeProfit;

  const potentialLossPerUnit =
    action === "LONG"
      ? entryPrice - stopLoss
      : stopLoss - entryPrice;

  if (
    potentialProfitPerUnit <= 0 ||
    potentialLossPerUnit <= 0
  ) {
    return null;
  }

  const riskRewardRatio =
    potentialProfitPerUnit / potentialLossPerUnit;

  return {
    potentialProfitPerUnit,
    potentialLossPerUnit,
    riskRewardRatio,
  };
}

export function calculateGabyAutoTradePositionSize(
  decision: GabyAutoTradeDecision,
  balance: number,
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES
) {
  const priceEconomics =
    calculateGabyAutoTradePriceEconomics(decision);

  if (
    !priceEconomics ||
    decision.entryPrice === null ||
    balance <= 0
  ) {
    return null;
  }

  const maxRiskAmount =
    balance *
    (GABY_AUTO_TRADE_CONFIG.maxRiskPercent / 100);

const roundTripFeeRate = 0.002;

const riskPerUnitWithFees =
  priceEconomics.potentialLossPerUnit +
  decision.entryPrice * roundTripFeeRate;

const riskBasedQuantity =
  maxRiskAmount / riskPerUnitWithFees;

const riskBasedNotional =
  riskBasedQuantity * decision.entryPrice;

const maxMarginAmount =
  balance *
  (GABY_AUTO_TRADE_CONFIG.maxMarginPercent / 100);

const marginDetails =
  getCoinbaseFuturesMarginDetails(
    symbol,
    riskBasedNotional,
    1
  );

const marginBasedNotional =
  marginDetails.marginRequired > 0
    ? riskBasedNotional *
      (maxMarginAmount / marginDetails.marginRequired)
    : riskBasedNotional;

const allowedNotional =
  Math.min(
    riskBasedNotional,
    marginBasedNotional
  );

const contracts =
  getCoinbaseFuturesContractsFromNotional(
    symbol,
    allowedNotional,
    decision.entryPrice
  );

  if (contracts < 1) {
    return null;
  }

  const position =
    buildCoinbaseFuturesPosition(
      symbol,
      contracts,
      decision.entryPrice
    );

  const actualPotentialLoss =
    priceEconomics.potentialLossPerUnit *
    position.quantity;

  const riskPercent =
    (actualPotentialLoss / balance) * 100;

  return {
    maxRiskAmount,
    contracts,
    quantity: position.quantity,
    positionSize: position.positionSize,
    riskPercent,
  };

}

export function calculateGabyAutoTradeEconomics(
  decision: GabyAutoTradeDecision,
  balance: number,
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  selectedLeverage: number
) {
  const priceEconomics =
    calculateGabyAutoTradePriceEconomics(decision);

  const sizing =
    calculateGabyAutoTradePositionSize(
      decision,
      balance,
      symbol
    );

  if (!priceEconomics || !sizing) {
    return null;
  }

  const potentialGrossProfit =
    priceEconomics.potentialProfitPerUnit *
    sizing.quantity;

  const potentialLoss =
    priceEconomics.potentialLossPerUnit *
    sizing.quantity;

  const marginDetails =
    getCoinbaseFuturesMarginDetails(
      symbol,
      sizing.positionSize,
      selectedLeverage
    );

  const coinbaseFuturesFeeRate = 0.001;

  const estimatedEntryFee =
    sizing.positionSize * coinbaseFuturesFeeRate;

  const estimatedExitFee =
    sizing.positionSize * coinbaseFuturesFeeRate;

  const estimatedTotalFees =
    estimatedEntryFee + estimatedExitFee;

  const requiredPriceMove =
    sizing.quantity > 0
      ? estimatedTotalFees / sizing.quantity
      : 0;

  const breakEvenPrice =
    decision.entryPrice !== null
      ? decision.action === "LONG"
        ? decision.entryPrice + requiredPriceMove
        : decision.entryPrice - requiredPriceMove
      : null;

  const potentialNetProfit =
    potentialGrossProfit - estimatedTotalFees;

  const potentialLossWithFees =
    potentialLoss + estimatedTotalFees;

const netRiskRewardRatio =
  potentialLossWithFees > 0
    ? potentialNetProfit / potentialLossWithFees
    : 0;

const netReturnOnMarginPercent =
  marginDetails.marginRequired > 0
    ? (potentialNetProfit / marginDetails.marginRequired) * 100
    : 0;

  const riskPercentWithFees =
    balance > 0
      ? (potentialLossWithFees / balance) * 100
      : 0;

  const maintenanceBuffer = 0.005;

  const liquidationPrice =
    marginDetails.effectiveLeverage > 1 &&
    decision.entryPrice !== null
      ? decision.action === "LONG"
        ? decision.entryPrice *
          (1 -
            1 / marginDetails.effectiveLeverage +
            maintenanceBuffer)
        : decision.entryPrice *
          (1 +
            1 / marginDetails.effectiveLeverage -
            maintenanceBuffer)
      : null;

  return {
    contracts: sizing.contracts,
    positionSize: sizing.positionSize,
    quantity: sizing.quantity,

    marginSession: marginDetails.session,
    effectiveLeverage: marginDetails.effectiveLeverage,
    marginRequired: marginDetails.marginRequired,
    initialMarginRate: marginDetails.marginRate,
    liquidationPrice,

    potentialGrossProfit,
    potentialNetProfit,
    potentialLoss,
    potentialLossWithFees,

    estimatedEntryFee,
    estimatedExitFee,
    estimatedTotalFees,
    breakEvenPrice,

riskRewardRatio:
  priceEconomics.riskRewardRatio,

netRiskRewardRatio,
netReturnOnMarginPercent,

riskPercent: sizing.riskPercent,
    riskPercentWithFees,
  };
}

// ============================================================
// VALIDATION
// TradeNestX controls whether Gaby may execute
// ============================================================

export function validateGabyAutoTradeDecision(
  decision: GabyAutoTradeDecision,
  balance: number,
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  selectedLeverage: number
) {
  if (decision.action === "NO_TRADE") {
    return { valid: false, reason: decision.reason };
  }

  if (
    !decision.entryPrice ||
    !decision.stopLoss ||
    !decision.takeProfit
  ) {
    return {
      valid: false,
      reason: "Incomplete trade plan.",
    };
  }

  const priceEconomics =
    calculateGabyAutoTradePriceEconomics(decision);

  if (!priceEconomics) {
    return {
      valid: false,
      reason: "Invalid Stop Loss or Take Profit structure.",
    };
  }

  const economics =
    calculateGabyAutoTradeEconomics(
      decision,
      balance,
      symbol,
      selectedLeverage
    );

  if (!economics) {
    return {
      valid: false,
      reason: "Unable to calculate pre-trade economics.",
    };
  }

  if (economics.potentialNetProfit <= 0) {
    return {
      valid: false,
      reason:
        "Take Profit would not produce a positive net profit after estimated fees.",
      priceEconomics,
      economics,
    };
  }

if (
  economics.netRiskRewardRatio <
  GABY_AUTO_TRADE_CONFIG.minRiskRewardRatio
) {
  return {
    valid: false,
    reason: `Trade does not meet the minimum ${GABY_AUTO_TRADE_CONFIG.minRiskRewardRatio}:1 net reward-to-risk requirement after estimated fees.`,
    priceEconomics,
    economics,
  };
}

if (
  economics.netReturnOnMarginPercent <
  GABY_AUTO_TRADE_CONFIG.minNetReturnOnMarginPercent
) {
  return {
    valid: false,
    reason: `Trade does not meet the minimum ${GABY_AUTO_TRADE_CONFIG.minNetReturnOnMarginPercent}% net return on required margin after estimated fees.`,
    priceEconomics,
    economics,
  };
}

  const marginPercent =
    balance > 0
      ? (economics.marginRequired / balance) * 100
      : 100;

  if (
    marginPercent >
    GABY_AUTO_TRADE_CONFIG.maxMarginPercent
  ) {
    return {
      valid: false,
      reason: `Required margin exceeds the ${GABY_AUTO_TRADE_CONFIG.maxMarginPercent}% benchmark capital-allocation limit.`,
      priceEconomics,
      economics,
    };
  }

  if (
    economics.riskPercentWithFees >
    GABY_AUTO_TRADE_CONFIG.maxRiskPercent
  ) {
    return {
      valid: false,
      reason: "Trade exceeds benchmark maximum risk.",
      priceEconomics,
      economics,
    };
  }

  if (
    economics.liquidationPrice !== null &&
    (
      (decision.action === "LONG" &&
        decision.stopLoss <= economics.liquidationPrice) ||
      (decision.action === "SHORT" &&
        decision.stopLoss >= economics.liquidationPrice)
    )
  ) {

    return {
      valid: false,
      reason: "Stop Loss is beyond the Coinbase liquidation price.",
      priceEconomics,
      economics,
    };
  }

  if (
    economics.marginRequired +
      economics.estimatedEntryFee >
    balance
  ) {
    return {
      valid: false,
      reason:
        "Insufficient benchmark balance for required Coinbase margin plus entry fee.",
      priceEconomics,
      economics,
    };
  }

  return {
    valid: true,
    reason: "Valid pre-trade structure.",
    priceEconomics,
    economics,
  };

}

// ============================================================
// BENCHMARK POSITION
// ============================================================

export type GabyAutoTradePosition = {
  id: string;
  firestoreTradeId: string | null;

  symbol: string;
  side: "LONG" | "SHORT";

  contracts: number;
  quantity: number;
  positionSize: number;

  entryPrice: number;
  stopLoss: number;
  initialStopLoss: number;
  takeProfit: number;
  liquidationPrice: number | null;

  marginRequired: number;
  effectiveLeverage: number;
  marginSession: "INTRADAY" | "OVERNIGHT";

  entryFee: number;

  openedAt: string;
};

export function buildGabyAutoTradePosition(
  decision: GabyAutoTradeDecision,
  economics: any,
  symbol: string
): GabyAutoTradePosition | null {
  if (
    decision.action === "NO_TRADE" ||
    decision.entryPrice === null ||
    decision.stopLoss === null ||
    decision.takeProfit === null
  ) {
    return null;
  }

return {
  id: crypto.randomUUID(),
  firestoreTradeId: null,
  symbol,
    side: decision.action,

    contracts: economics.contracts,
    quantity: economics.quantity,
    positionSize: economics.positionSize,

    entryPrice: decision.entryPrice,
    stopLoss: decision.stopLoss,
    initialStopLoss: decision.stopLoss,
    takeProfit: decision.takeProfit,
    liquidationPrice: economics.liquidationPrice,

    marginRequired: economics.marginRequired,
    effectiveLeverage: economics.effectiveLeverage,
    marginSession: economics.marginSession,

    entryFee: economics.estimatedEntryFee,

    openedAt: new Date().toISOString(),
  };
}

export type GabyAutoTradeAccount = {
  balance: number;
  marginUsed: number;
  openPosition: GabyAutoTradePosition | null;
};

export function createGabyAutoTradeAccount(): GabyAutoTradeAccount {
  return {
    balance: GABY_AUTO_TRADE_CONFIG.startingBalance,
    marginUsed: 0,
    openPosition: null,
  };
}

export function openGabyAutoTradePosition(
  account: GabyAutoTradeAccount,
  position: GabyAutoTradePosition
): GabyAutoTradeAccount {
  if (account.openPosition) {
    return account;
  }

  const totalRequired =
    position.marginRequired + position.entryFee;

  if (totalRequired > account.balance) {
    return account;
  }

  return {
    balance: account.balance - totalRequired,
    marginUsed: position.marginRequired,
    openPosition: position,
  };
}

export type GabyAutoTradeCloseReason =
  | "TAKE_PROFIT"
  | "STOP_LOSS"
  | "LIQUIDATION";

export type GabyAutoTradeClosedPosition = {
  position: GabyAutoTradePosition;

  exitPrice: number;
  exitFee: number;

  grossPnl: number;
  netPnl: number;

  reason: GabyAutoTradeCloseReason;
  closedAt: string;
};

export function getGabyAutoTradeCloseReason(
  position: GabyAutoTradePosition,
  currentPrice: number
): GabyAutoTradeCloseReason | null {
  if (position.side === "LONG") {
    if (
      position.liquidationPrice !== null &&
      currentPrice <= position.liquidationPrice
    ) {
      return "LIQUIDATION";
    }

    if (currentPrice <= position.stopLoss) {
      return "STOP_LOSS";
    }

    if (currentPrice >= position.takeProfit) {
      return "TAKE_PROFIT";
    }
  }

  if (position.side === "SHORT") {
    if (
      position.liquidationPrice !== null &&
      currentPrice >= position.liquidationPrice
    ) {
      return "LIQUIDATION";
    }

    if (currentPrice >= position.stopLoss) {
      return "STOP_LOSS";
    }

    if (currentPrice <= position.takeProfit) {
      return "TAKE_PROFIT";
    }
  }

  return null;
}

export function buildGabyAutoTradeClosedPosition(
  position: GabyAutoTradePosition,
  exitPrice: number,
  reason: GabyAutoTradeCloseReason
): GabyAutoTradeClosedPosition {
  const grossPnl =
    position.side === "LONG"
      ? (exitPrice - position.entryPrice) *
        position.quantity
      : (position.entryPrice - exitPrice) *
        position.quantity;

  const exitFee =
    position.positionSize * 0.001;

  const netPnl =
    grossPnl - position.entryFee - exitFee;

  return {
    position,

    exitPrice,
    exitFee,

    grossPnl,
    netPnl,

    reason,
    closedAt: new Date().toISOString(),
  };
}

export function closeGabyAutoTradePosition(
  account: GabyAutoTradeAccount,
  closedPosition: GabyAutoTradeClosedPosition
): GabyAutoTradeAccount {
  if (!account.openPosition) {
    return account;
  }

  const releasedMargin =
    account.openPosition.marginRequired;

  const returnedAmount =
    releasedMargin +
    closedPosition.grossPnl -
    closedPosition.exitFee;

  return {
    balance: account.balance + returnedAmount,
    marginUsed: 0,
    openPosition: null,
  };
}

// ============================================================
// GABY AUTO TRADE — TRAILING STOP LOSS
// ============================================================

export function calculateGabyTrailingStopLoss(
  position: GabyAutoTradePosition,
  currentPrice: number
): number {
  const entry = position.entryPrice;
  const initialStop = position.initialStopLoss;
  const risk = Math.abs(entry - initialStop);

  if (risk <= 0 || position.quantity <= 0) {
    return position.stopLoss;
  }

  const profitDistance =
    position.side === "LONG"
      ? currentPrice - entry
      : entry - currentPrice;

  // Activate trailing SL after reaching 1:1 reward-to-risk.
  if (profitDistance < risk) {
    return position.stopLoss;
  }

  // Cover estimated entry and exit fees.
  const feeBuffer =
    (position.entryFee + position.positionSize * 0.001) /
    position.quantity;

  // Trail by one original risk unit.
  const trailingStop =
    position.side === "LONG"
      ? Math.max(entry + feeBuffer, currentPrice - risk)
      : Math.min(entry - feeBuffer, currentPrice + risk);

  // Never move the stop backward or beyond current price.
  if (position.side === "LONG") {
    return Math.min(
      currentPrice,
      Math.max(position.stopLoss, trailingStop)
    );
  }

  return Math.max(
    currentPrice,
    Math.min(position.stopLoss, trailingStop)
  );
}

export function monitorGabyAutoTradePosition(
  account: GabyAutoTradeAccount,
  currentPrice: number
) {
  const position = account.openPosition;

  if (!position) {
    return null;
  }

  const reason =
    getGabyAutoTradeCloseReason(
      position,
      currentPrice
    );

  if (!reason) {
    return null;
  }

  const closedPosition =
    buildGabyAutoTradeClosedPosition(
      position,
      currentPrice,
      reason
    );

  const updatedAccount =
    closeGabyAutoTradePosition(
      account,
      closedPosition
    );

  return {
    account: updatedAccount,
    closedPosition,
  };
}

// ============================================================
// PERFORMANCE
// ============================================================

export type GabyAutoTradePerformance = {
  totalTrades: number;
  wins: number;
  losses: number;
  netPnl: number;
  winRate: number;
};


// ============================================================
// EDUCATION METRICS
// ============================================================

export type GabyEducationMetrics = {
  trendAlignedTrades: number;
  strongEntries: number;
  disciplinedRiskTrades: number;
  noTradeDecisions: number;
};