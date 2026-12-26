import {
  isGlobalFuturesSymbol,
  type GlobalFuturesSymbol,
} from "./globalFuturesAssets";

// Published standard-margin position limits.
// Source:
// https://support.deribit.com/hc/en-us/articles/31424969384605-Linear-Perpetual
// Position limit data dated December 1, 2026.

export const GLOBAL_MARGIN_SPEC_DATE = "2026-12-01";

type MarginTier = 1 | 2 | 3 | 4 | 5 | 6;

const TIER_PARAMETERS = {
  1: { start: 50, end: 4, range: 0.05, steepness: 0.40 },
  2: { start: 50, end: 4, range: 0.04, steepness: 0.40 },
  3: { start: 50, end: 2, range: 0.04, steepness: 0.40 },
  4: { start: 25, end: 4, range: 0.03, steepness: 0.35 },
  5: { start: 25, end: 2, range: 0.02, steepness: 0.30 },
  6: { start: 10, end: 2, range: 0.02, steepness: 0.25 },
} as const;

export const GLOBAL_MARGIN_PRODUCTS: Record<
  GlobalFuturesSymbol,
  {
    tier: MarginTier;
    maxQuantity: number;
  }
> = {
  BTC:    { tier: 1, maxQuantity: 1769 },
  ETH:    { tier: 1, maxQuantity: 54916 },
  SOL:    { tier: 1, maxQuantity: 430919 },
  XRP:    { tier: 1, maxQuantity: 30700000 },

  DOGE:   { tier: 4, maxQuantity: 80310104 },
  ADA:    { tier: 3, maxQuantity: 31277368 },
  BNB:    { tier: 4, maxQuantity: 6386 },
  LINK:   { tier: 3, maxQuantity: 767731 },
  AVAX:   { tier: 4, maxQuantity: 226000 },
  SUI:    { tier: 4, maxQuantity: 7539962 },

  HBAR:   { tier: 2, maxQuantity: 84184532 },
  LTC:    { tier: 2, maxQuantity: 84135 },
  BCH:    { tier: 5, maxQuantity: 24100 },
  DOT:    { tier: 2, maxQuantity: 4238725 },
  UNI:    { tier: 3, maxQuantity: 1106239 },
  AAVE:   { tier: 3, maxQuantity: 34165 },
  ATOM:   { tier: 4, maxQuantity: 562556 },
  NEAR:   { tier: 4, maxQuantity: 1160712 },

  SHIB:   { tier: 5, maxQuantity: 874125874 },
  PEPE:   { tier: 4, maxQuantity: 1410000000 },

  OP:     { tier: 5, maxQuantity: 5845674 },
  RENDER: { tier: 4, maxQuantity: 562240 },
  INJ:    { tier: 5, maxQuantity: 190791 },
  ARB:    { tier: 4, maxQuantity: 6840257 },

  HYPE:   { tier: 3, maxQuantity: 210047 },
  ZEC:    { tier: 5, maxQuantity: 6648 },
  XLM:    { tier: 4, maxQuantity: 24091741 },
  TAO:    { tier: 5, maxQuantity: 26881 },
  ENA:    { tier: 3, maxQuantity: 22785272 },

  QNT:    { tier: 6, maxQuantity: 1819 },
  VVV:    { tier: 6, maxQuantity: 54900 },
  PAXG:   { tier: 2, maxQuantity: 1152 },
  MORPHO: { tier: 6, maxQuantity: 355682 },
  PUMP:   { tier: 5, maxQuantity: 1693766938 },

  ASTER:  { tier: 5, maxQuantity: 9884158 },
  WLD:    { tier: 5, maxQuantity: 11084017 },
  ALGO:   { tier: 4, maxQuantity: 13361839 },
  ICP:    { tier: 3, maxQuantity: 253979 },
  ETC:    { tier: 3, maxQuantity: 86048 },

  ONDO:   { tier: 4, maxQuantity: 2288853 },
  PEARL:  { tier: 6, maxQuantity: 179441 },
  POL:    { tier: 3, maxQuantity: 6775068 },
  STRK:   { tier: 5, maxQuantity: 15579560 },
  ZRO:    { tier: 6, maxQuantity: 185292 },
  DASH:   { tier: 3, maxQuantity: 41400 },
};

export function getGlobalFuturesStandardMargin(
  symbol: string,
  positionQuantity: number,
  markPrice: number,
  liveMaxLeverage: number
) {
  if (
    !isGlobalFuturesSymbol(symbol) ||
    !Number.isFinite(positionQuantity) ||
    positionQuantity < 0 ||
    !Number.isFinite(markPrice) ||
    markPrice <= 0 ||
    !Number.isFinite(liveMaxLeverage) ||
    liveMaxLeverage <= 0
  ) {
    return null;
  }

  const specification = GLOBAL_MARGIN_PRODUCTS[symbol];

  const tier = TIER_PARAMETERS[specification.tier];

  // Do not use outdated margin rules if the live
  // instrument's maximum leverage has changed.

  if (
    liveMaxLeverage !== tier.start ||
    positionQuantity > specification.maxQuantity
  ) {
    return null;
  }

  const positionRatio =
    positionQuantity / specification.maxQuantity;

  const adjustedRatio = Math.max(
    0,
    (positionRatio - tier.range) / (1 - tier.range)
  );

  const maxLeverage =
    tier.start *
    Math.pow(
      tier.start / tier.end,
      -Math.pow(adjustedRatio, tier.steepness)
    );

  const initialMarginRate = 1 / maxLeverage;

  const maintenanceMarginRate =
    initialMarginRate * (2 / 3);

  const notionalAtMark =
    positionQuantity * markPrice;

  if (!Number.isFinite(notionalAtMark)) {
    return null;
  }

  return {
    tier: specification.tier,
    specificationDate: GLOBAL_MARGIN_SPEC_DATE,

    maxPositionQuantity: specification.maxQuantity,
    maxLeverage,
    notionalAtMark,

    initialMarginRate,
    maintenanceMarginRate,

    initialMargin:
      notionalAtMark * initialMarginRate,

    maintenanceMargin:
      notionalAtMark * maintenanceMarginRate,
  };
}