import {
  COINBASE_FUTURES_CONTRACT_SIZES,
  buildCoinbaseFuturesPosition,
  getCoinbaseFuturesContractsFromNotional,
  getCoinbaseFuturesLiveMarginDetails,
  getCoinbaseFuturesLiquidationPrice,
  isValidCoinbaseFuturesMarginRates,
  type CoinbaseFuturesMarginRates,
} from "../data/coinbaseFutures";

// ============================================================
// GABY AUTO TRADE V3 — DAILY SWING STRATEGY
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
// AUTOTRADE V3 - GRAVITY STRATEGY
// ============================================================

type GravityLevel = {
  name: string;
  price: number;
};

function getGravityLevels(
  timeframe: AutoTradeTimeframe,
  name: string,
  price: number
): GravityLevel[] {
  const analysis = getAutoTradeMAAnalysis(
    timeframe.candles,
    price
  );

  return [analysis.ma7, analysis.ma25, analysis.ma99]
    .flatMap((ma) =>
      ma && Number.isFinite(ma.current) && ma.current > 0
        ? [{
            name: `${name} MA${ma.period}`,
            price: ma.current,
          }]
        : []
    );
}

function findGravityShape(
  candles: AutoTradeCandle[],
  direction: number,
  averageRange: number
) {
  const last = candles.length - 1;

  if (last < 8) return null;

  // Normalize bullish and bearish shapes.
  const value = (index: number) =>
    direction * candles[index].close;

  // Ignore small fluctuations relative to market volatility.
  const noise = averageRange * 0.5;

  // Confirm recovery using completed candles.
  if (
    value(last) <= value(last - 1) ||
    value(last - 1) <= value(last - 2)
  ) {
    return null;
  }

  // Discover the actual turning point.
  let pivot = last;

  for (let i = last - 1; i >= 0; i--) {
    if (value(i) < value(pivot)) {
      pivot = i;
    } else if (value(i) - value(pivot) >= noise) {
      break;
    }
  }

  if (
    last - pivot < 2 ||
    value(last) - value(pivot) < noise
  ) {
    return null;
  }

  // Discover where the preceding directional swing began.
  let swingStart = pivot;

  for (let i = pivot - 1; i >= 0; i--) {
    if (value(i) > value(swingStart)) {
      swingStart = i;
    } else if (value(swingStart) - value(i) >= noise) {
      break;
    }
  }

  if (pivot - swingStart < 2) {
    return null;
  }

  const middle = Math.floor((swingStart + pivot) / 2);

  // Compare pressure during the first and second halves
  // of the actual swing, regardless of its duration.
  const earlyPressure =
    (value(swingStart) - value(middle)) /
    (middle - swingStart);

  const latePressure =
    (value(middle) - value(pivot)) /
    (pivot - middle);

  if (
    earlyPressure <= 0 ||
    latePressure < 0 ||
    latePressure > earlyPressure
  ) {
    return null;
  }

  const startMA = calculateAutoTradeMA(
    candles.slice(0, swingStart + 1),
    7,
    candles[swingStart].close
  );

  const pivotMA = calculateAutoTradeMA(
    candles.slice(0, pivot + 1),
    7,
    candles[pivot].close
  );

  if (!startMA || !pivotMA) {
    return null;
  }

  const initialDistance =
    direction *
    (startMA.current - candles[swingStart].close);

  const extendedDistance =
    direction *
    (pivotMA.current - candles[pivot].close);

  // Price became extended while directional pressure weakened.
  if (
    extendedDistance < averageRange ||
    extendedDistance <= initialDistance
  ) {
    return null;
  }

  const swing = candles.slice(swingStart);

  return {
    extreme:
      direction === 1
        ? Math.min(...swing.map((c) => c.low))
        : Math.max(...swing.map((c) => c.high)),
  };
}

export function buildGabyAutoTradeDecision(
  market: GabyAutoTradeMarketInput
): GabyAutoTradeDecision {
  const { daily, weekly, monthly, price } = market;

  if (
    !daily ||
    !weekly ||
    !monthly ||
    !Number.isFinite(price) ||
    price <= 0 ||
    daily.candles.length < 99 ||
    weekly.candles.length < 25 ||
    monthly.candles.length < 25
  ) {
    return buildNoTradeDecision(
      "Insufficient gravity context."
    );
  }

  const latest = daily.candles[daily.candles.length - 1];
  const previous = daily.candles[daily.candles.length - 2];

  const averageRange = getAverageDailyRange(
    daily.candles.slice(0, -1)
  );

  if (!Number.isFinite(averageRange) || averageRange <= 0) {
    return buildNoTradeDecision(
      "Daily price range unavailable."
    );
  }

  const tolerance = averageRange * 0.15;

  const dailyLevels = getGravityLevels(daily, "Daily", price);
  const weeklyLevels = getGravityLevels(weekly, "Weekly", price);
  const monthlyLevels = getGravityLevels(monthly, "Monthly", price);

  const movingAverages = [
    ...dailyLevels,
    ...weeklyLevels,
    ...monthlyLevels,
  ];

  const support = [
    ...daily.supportLevels,
    ...weekly.supportLevels,
    ...monthly.supportLevels,
  ];

  const resistance = [
    ...daily.resistanceLevels,
    ...weekly.resistanceLevels,
    ...monthly.resistanceLevels,
  ];

  const nearestMA = (levels: GravityLevel[]) =>
    [...levels].sort(
      (a, b) =>
        Math.abs(a.price - price) -
        Math.abs(b.price - price)
    )[0];

  const monthlyGravity = nearestMA(monthlyLevels);
  const weeklyGravity = nearestMA(weeklyLevels);

  const higherGravity =
    monthlyGravity &&
    Math.abs(monthlyGravity.price - price) > tolerance
      ? monthlyGravity
      : weeklyGravity;

  const gravityContext = [
    monthlyGravity,
    weeklyGravity,
  ]
    .filter((level): level is GravityLevel => Boolean(level))
    .map((level) =>
      `${level.name}: ${(
        (level.price - price) / price * 100
      ).toFixed(2)}%`
    )
    .join(", ");

  // The completed daily candle determines timing.
  const direction =
    latest.close > previous.close &&
    latest.close > latest.open
      ? 1
      : latest.close < previous.close &&
        latest.close < latest.open
        ? -1
        : 0;

  if (direction === 0) {
    return buildNoTradeDecision(
      "Waiting for a clear daily price reaction."
    );
  }

  const isLong = direction === 1;

  const action: "LONG" | "SHORT" =
    isLong ? "LONG" : "SHORT";

  // An MA and a horizontal zone can form one obstacle.
  const reactionZones = isLong ? support : resistance;

  const reactionMAs = [
    ...getGravityLevels(
      { ...daily, candles: daily.candles.slice(0, -1) },
      "Daily",
      previous.close
    ),
    ...weeklyLevels,
    ...monthlyLevels,
  ];

  const rejection = reactionZones.find((zone) =>
    reactionMAs.some((ma) => {
      const confluence =
        ma.price >= zone.low - tolerance &&
        ma.price <= zone.high + tolerance;

      if (!confluence) return false;

      const boundary = isLong
        ? Math.max(zone.high, ma.price)
        : Math.min(zone.low, ma.price);

      const touched =
        latest.low <= zone.high + tolerance &&
        latest.high >= zone.low - tolerance &&
        latest.low <= ma.price + tolerance &&
        latest.high >= ma.price - tolerance;

      return (
        touched &&
        direction * (previous.close - boundary) >= 0 &&
        direction * (latest.close - boundary) > 0 &&
        direction * (price - boundary) > 0
      );
    })
  );

  const shape = findGravityShape(
    daily.candles,
    direction,
    averageRange
  );

  if (!rejection && !shape) {
    return buildNoTradeDecision(
      "Waiting for a gravity return or confirmed obstacle rejection."
    );
  }

  const setup = rejection
    ? "OBSTACLE_REJECTION"
    : "GRAVITY_RETURN";

  // Do not assume the first U-shape will break an obstacle.
  const maTargets = movingAverages.filter(
    (level) =>
      direction * (level.price - latest.close) >= 0
  );

  if (!rejection && maTargets.length === 0) {
    return buildNoTradeDecision(
      "No moving average destination remains."
    );
  }

  const structuralTargets: GravityLevel[] = isLong
    ? resistance
        .filter((zone) => zone.high >= latest.close)
        .map((zone) => ({
          name: "Resistance",
          price: Math.max(zone.low, latest.close),
        }))
    : support
        .filter((zone) => zone.low <= latest.close)
        .map((zone) => ({
          name: "Support",
          price: Math.min(zone.high, latest.close),
        }));

  const target = [
    ...maTargets,
    ...structuralTargets,
  ].sort(
    (a, b) => direction * (a.price - b.price)
  )[0];

  if (
    !target ||
    !Number.isFinite(target.price) ||
    target.price <= 0 ||
    direction * (target.price - price) <= 0 ||
    direction * (target.price - latest.close) <= 0
  ) {
    return buildNoTradeDecision(
      "Price has already reached the next obstacle."
    );
  }

  const extreme = rejection
    ? isLong
      ? Math.min(latest.low, rejection.low)
      : Math.max(latest.high, rejection.high)
    : shape!.extreme;

  const stopLoss = extreme - direction * tolerance;
  const takeProfit = target.price;

  const risk = direction * (price - stopLoss);
  const reward = direction * (takeProfit - price);

  if (
    !Number.isFinite(risk) ||
    !Number.isFinite(reward) ||
    stopLoss <= 0 ||
    risk <= 0 ||
    reward <= 0
  ) {
    return buildNoTradeDecision(
      "Gravity setup is no longer valid."
    );
  }

  const riskRewardRatio = reward / risk;

  if (
    riskRewardRatio <
    GABY_AUTO_TRADE_CONFIG.minRiskRewardRatio
  ) {
    return buildNoTradeDecision(
      "Insufficient room before the next obstacle."
    );
  }

  const higherTimeframeAlignment =
    higherGravity
      ? direction * (higherGravity.price - price) > 0
      : null;

  const reason =
    `${setup}: ${isLong ? "Bullish" : "Bearish"} reaction. ` +
    `Next obstacle: ${target.name}. ${gravityContext}.`;

  console.log("GABY AUTO TRADE V3:", {
    symbol: market.symbol,
    setup,
    action,
    gravityContext,
    target: target.name,
    stopLoss,
    takeProfit,
    riskRewardRatio,
  });

  return {
    ...buildNoTradeDecision(reason),
    action,

    // Compatibility field, not a probability estimate.
    confidence: 0,

    higherTimeframeTrend: gravityContext,
    higherTimeframeAlignment,

    entryPrice: price,
    stopLoss,
    takeProfit,
    riskRewardRatio,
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
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  marginRates: CoinbaseFuturesMarginRates | null,
  date = new Date()
) {
  if (decision.action === "NO_TRADE") return null;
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
  getCoinbaseFuturesLiveMarginDetails(
    marginRates,
    decision.action,
    riskBasedNotional,
    date
  );

if (!marginDetails) return null;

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
  marginRates: CoinbaseFuturesMarginRates | null,
  date = new Date()
) {
  const priceEconomics =
    calculateGabyAutoTradePriceEconomics(decision);

  const sizing =
    calculateGabyAutoTradePositionSize(
      decision,
      balance,
      symbol,
      marginRates,
      date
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

  if (decision.action === "NO_TRADE") return null;

  const marginDetails =
    getCoinbaseFuturesLiveMarginDetails(
      marginRates,
      decision.action,
      sizing.positionSize,
      date
    );

  if (!marginDetails) return null;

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

  const liquidationPrice =
    decision.entryPrice !== null
      ? getCoinbaseFuturesLiquidationPrice(
          decision.action,
          decision.entryPrice,
          marginDetails.marginRate
        )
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
  marginRates: CoinbaseFuturesMarginRates | null,
  date = new Date()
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

  if (!isValidCoinbaseFuturesMarginRates(marginRates)) {
    return {
      valid: false,
      reason: "Verified Coinbase margin rates unavailable.",
    };
  }

  const economics =
    calculateGabyAutoTradeEconomics(
      decision,
      balance,
      symbol,
      marginRates,
      date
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