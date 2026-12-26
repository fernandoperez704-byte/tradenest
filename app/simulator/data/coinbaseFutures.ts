export const COINBASE_FUTURES_PRODUCT_IDS = {
  BTC: "BIP-20DEC30-CDE",
  ETH: "ETP-20DEC30-CDE",
  SOL: "SLP-20DEC30-CDE",
  XRP: "XPP-20DEC30-CDE",
  DOGE: "DOP-20DEC30-CDE",

  ADA: "ADP-20DEC30-CDE",
  BNB: "BNB-20DEC30-CDE",
  LINK: "LNP-20DEC30-CDE",
  AVAX: "AVP-20DEC30-CDE",
  SUI: "SUP-20DEC30-CDE",
  HBAR: "HEP-20DEC30-CDE",
  LTC: "LCP-20DEC30-CDE",
  BCH: "BCP-20DEC30-CDE",
  DOT: "POP-20DEC30-CDE",
  AAVE: "AVE-20DEC30-CDE",
  NEAR: "NER-20DEC30-CDE",

  SHIB: "SHP-20DEC30-CDE",
  PEPE: "PEP-20DEC30-CDE",
  XLM: "XLP-20DEC30-CDE",
  HYPE: "HYP-20DEC30-CDE",
  ZEC: "ZEC-20DEC30-CDE",
  ENA: "ENA-20DEC30-CDE",
  ONDO: "OND-20DEC30-CDE",
  PAXG: "PAU-20DEC30-CDE",
};

export const COINBASE_FUTURES_PRICE_FORMATS = {
  BTC: { precision: 0, minMove: 5 },
  ETH: { precision: 1, minMove: 0.5 },
  SOL: { precision: 2, minMove: 0.01 },
  XRP: { precision: 4, minMove: 0.0001 },
  DOGE: { precision: 5, minMove: 0.00001 },
  ADA: { precision: 4, minMove: 0.0001 },
  BNB: { precision: 2, minMove: 0.05 },
  LINK: { precision: 3, minMove: 0.001 },
  AVAX: { precision: 2, minMove: 0.01 },
  SUI: { precision: 4, minMove: 0.0001 },
  HBAR: { precision: 5, minMove: 0.00001 },
  LTC: { precision: 2, minMove: 0.01 },
  BCH: { precision: 2, minMove: 0.05 },
  DOT: { precision: 3, minMove: 0.001 },
  AAVE: { precision: 2, minMove: 0.01 },
  NEAR: { precision: 4, minMove: 0.0001 },
  SHIB: { precision: 5, minMove: 0.00001 },
  PEPE: { precision: 6, minMove: 0.000001 },
  XLM: { precision: 5, minMove: 0.00001 },
  HYPE: { precision: 2, minMove: 0.01 },
  ZEC: { precision: 2, minMove: 0.05 },
  ENA: { precision: 5, minMove: 0.00001 },
  ONDO: { precision: 4, minMove: 0.0001 },
  PAXG: { precision: 1, minMove: 0.1 },
} as const;

export function getCoinbaseFuturesPriceFormat(symbol: string) {
  const formats: Record<
    string,
    { precision: number; minMove: number }
  > = COINBASE_FUTURES_PRICE_FORMATS;

  return formats[symbol] ?? {
    precision: 2,
    minMove: 0.01,
  };
}

export const COINBASE_FUTURES_CONTRACT_SIZES = {
  BTC: 0.01,
  ETH: 0.1,
  SOL: 5,
  XRP: 500,
  DOGE: 5000,

  ADA: 1000,
  BNB: 1,
  LINK: 50,
  AVAX: 10,
  SUI: 500,
  HBAR: 5000,
  LTC: 5,
  BCH: 1,
  DOT: 100,
  AAVE: 5,
  NEAR: 500,

  SHIB: 10000,
  PEPE: 100000,
  XLM: 5000,
  HYPE: 10,
  ZEC: 1,
  ENA: 5000,
  ONDO: 1000,
  PAXG: 1,
};

export const COINBASE_FUTURES_LEVERAGE_RANGES = {
  BTC: { min: 4, max: 10 },
  ETH: { min: 4, max: 10 },
  SOL: { min: 3, max: 5 },
  XRP: { min: 3, max: 5 },
  DOGE: { min: 2, max: 4 },
  ADA: { min: 4, max: 5 },
  BNB: { min: 3, max: 4 },
  LINK: { min: 3, max: 5 },
  AVAX: { min: 3, max: 5 },
  SUI: { min: 3, max: 4 },
  HBAR: { min: 3, max: 4 },
  LTC: { min: 3, max: 4 },
  BCH: { min: 2, max: 4 },
  DOT: { min: 2, max: 5 },
  AAVE: { min: 2, max: 4 },
  NEAR: { min: 3, max: 5 },
  SHIB: { min: 2, max: 4 },
  PEPE: { min: 2, max: 4 },
  XLM: { min: 2, max: 4 },
  HYPE: { min: 1, max: 5 },
  ZEC: { min: 1, max: 4 },
  ENA: { min: 1, max: 3 },
  ONDO: { min: 2, max: 4 },
  PAXG: { min: 4, max: 10 },
} as const;

export function getCoinbaseFuturesLeverageRange(
  symbol: keyof typeof COINBASE_FUTURES_LEVERAGE_RANGES
) {
  return COINBASE_FUTURES_LEVERAGE_RANGES[symbol];
}

export function clampCoinbaseFuturesLeverage(
  symbol: keyof typeof COINBASE_FUTURES_LEVERAGE_RANGES,
  leverage: number
) {
  const range = getCoinbaseFuturesLeverageRange(symbol);

  return Math.min(
    Math.max(leverage, range.min),
    range.max
  );
}

export function getCoinbaseFuturesContractSize(
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES
) {
  return COINBASE_FUTURES_CONTRACT_SIZES[symbol];
}

export function getCoinbaseFuturesQuantity(
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  contracts: number
) {
  return contracts * getCoinbaseFuturesContractSize(symbol);
}

export function getCoinbaseFuturesNotional(
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  contracts: number,
  price: number
) {
  const quantity = getCoinbaseFuturesQuantity(
    symbol,
    contracts
  );

  return quantity * price;
}

export function getCoinbaseFuturesContractsFromNotional(
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  notional: number,
  price: number
) {
  const contractSize =
    getCoinbaseFuturesContractSize(symbol);

  const contractNotional =
    contractSize * price;

  if (contractNotional <= 0) return 0;

  return Math.floor(notional / contractNotional);
}

export function isValidCoinbaseFuturesContractAmount(
  contracts: number
) {
  return Number.isInteger(contracts) && contracts >= 1;
}

export function buildCoinbaseFuturesPosition(
  symbol: keyof typeof COINBASE_FUTURES_CONTRACT_SIZES,
  contracts: number,
  price: number
) {
  const contractSize =
    getCoinbaseFuturesContractSize(symbol);

  const quantity =
    getCoinbaseFuturesQuantity(symbol, contracts);

  const positionSize =
    getCoinbaseFuturesNotional(symbol, contracts, price);

  return {
    contracts,
    contractSize,
    quantity,
    positionSize,
  };
}

export type CoinbaseFuturesMarginSession =
  | "INTRADAY"
  | "OVERNIGHT";

export function getCoinbaseFuturesMarginSession(
  date = new Date()
): CoinbaseFuturesMarginSession {
  const easternTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const weekday =
    easternTime.find((part) => part.type === "weekday")
      ?.value ?? "";

  const hour = Number(
    easternTime.find((part) => part.type === "hour")
      ?.value ?? 0
  );

  const minute = Number(
    easternTime.find((part) => part.type === "minute")
      ?.value ?? 0
  );

  const minutesSinceMidnight = hour * 60 + minute;

  const isWeekday =
    weekday === "Mon" ||
    weekday === "Tue" ||
    weekday === "Wed" ||
    weekday === "Thu";

  if (
    isWeekday &&
    (minutesSinceMidnight < 16 * 60 ||
      minutesSinceMidnight >= 18 * 60)
  ) {
    return "INTRADAY";
  }

  if (
    weekday === "Fri" &&
    minutesSinceMidnight < 16 * 60
  ) {
    return "INTRADAY";
  }

  if (
    weekday === "Sun" &&
    minutesSinceMidnight >= 18 * 60
  ) {
    return "INTRADAY";
  }

  return "OVERNIGHT";
}

export function getCoinbaseFuturesMarginDetails(
  symbol: keyof typeof COINBASE_FUTURES_LEVERAGE_RANGES,
  notional: number,
  selectedLeverage: number,
  date = new Date()
) {
  const session = getCoinbaseFuturesMarginSession(date);

  const leverageRange =
    getCoinbaseFuturesLeverageRange(symbol);

  const effectiveLeverage =
    session === "INTRADAY"
      ? Math.min(
          Math.max(selectedLeverage, leverageRange.min),
          leverageRange.max
        )
      : leverageRange.min;

  const marginRequired =
    effectiveLeverage > 0
      ? notional / effectiveLeverage
      : 0;

  const marginRate =
    effectiveLeverage > 0
      ? 1 / effectiveLeverage
      : 0;

  return {
    session,
    effectiveLeverage,
    marginRequired,
    marginRate,
  };
}