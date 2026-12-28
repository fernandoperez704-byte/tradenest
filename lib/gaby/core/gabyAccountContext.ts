const MAX_ROWS = 100;

function record(value: unknown): value is Record<string, unknown> {
  return !!value &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validSymbol(value: string) {
  return /^[A-Z0-9][A-Z0-9._-]{0,29}$/.test(value);
}

const numericFields = [
  "amount",
  "quantity",
  "contracts",
  "contractSize",
  "price",
  "entryPrice",
  "markPriceAtEntry",
  "averagePrice",
  "limitPrice",
  "margin",
  "marginBudget",
  "leverage",
  "positionSize",
  "initialMarginRate",
  "maintenanceMarginRate",
  "maintenanceMargin",
  "marginBalance",
  "marginRatio",
  "entryFee",
  "entryFeeRate",
  "exitFeeRateAtEntry",
  "estimatedExitFee",
  "estimatedRoundTripFees",
  "breakEvenPrice",
  "liquidationPrice",
  "takeProfit",
  "stopLoss",
  "fundingPaid",
  "requiredPriceMove",
  "requiredMovePercent",
  "placedAt",
] as const;

const modes = [
  "SPOT",
  "FUTURES",
  "COINBASE_FUTURES",
  "GLOBAL_FUTURES",
  "STOCKS",
];

function projectRow(value: unknown) {
  if (!record(value)) return null;

  const result: Record<string, unknown> = {};

  for (const key of numericFields) {
    const item = value[key];

    if (finite(item) || item === null) {
      result[key] = item;
    } else if (
      item === "" &&
      (key === "takeProfit" || key === "stopLoss")
    ) {
      result[key] = null;
    }
  }

  for (const key of ["coin", "symbol", "contractSymbol"]) {
    const item = value[key];

    if (
      typeof item === "string" &&
      /^[A-Z0-9][A-Z0-9._:/-]{0,63}$/.test(item)
    ) {
      result[key] = item;
    }
  }

  for (const key of ["mode", "marketMode"]) {
    const item = value[key];

    if (typeof item === "string" && modes.includes(item)) {
      result[key] = item;
    }
  }

  if (
    typeof value.side === "string" &&
    ["LONG", "SHORT", "BUY", "SELL"].includes(value.side)
  ) {
    result.side = value.side;
  }

  if (typeof value.useMax === "boolean") {
    result.useMax = value.useMax;
  }

  if (
    typeof value.openedAt === "string" &&
    /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(value.openedAt)
  ) {
    result.openedAt = value.openedAt;
  }

  return result;
}

export function buildGabyAccountSnapshot(value: unknown) {
  if (!record(value) || !finite(value.balance)) {
    return null;
  }

  let partial = value.partial === true;

  function numericMap(input: unknown) {
    if (!record(input)) return null;

    const entries = Object.entries(input);

    if (
      entries.some(([symbol, amount]) =>
        !validSymbol(symbol) || !finite(amount)
      )
    ) {
      partial = true;
    }

    const items = entries.filter(
      ([symbol, amount]) =>
        validSymbol(symbol) &&
        finite(amount) &&
        amount !== 0
    );

    if (items.length > MAX_ROWS) partial = true;

    return Object.fromEntries(items.slice(0, MAX_ROWS));
  }

  function detailMap(input: unknown) {
    if (!record(input)) return null;

    const items = Object.entries(input)
      .filter(([symbol]) => validSymbol(symbol));

    if (items.length > MAX_ROWS) partial = true;

    return Object.fromEntries(
      items.slice(0, MAX_ROWS).map(([symbol, details]) =>
        [symbol, projectRow(details)]
      )
    );
  }

  function orders(input: unknown) {
    if (!record(input)) return null;

    const row = projectRow(input);
    if (!row) return null;

    return {
      ...row,
      ...(record(input.request)
        ? { request: projectRow(input.request) }
        : {}),
    };
  }

  function rows(input: unknown) {
    if (!Array.isArray(input)) return null;

    if (input.length > MAX_ROWS) partial = true;

    return input.slice(0, MAX_ROWS).map(item => {
      const row = orders(item);

      if (!row) partial = true;

      return row;
    }).filter(item => item !== null);
  }

  return {
    balance: value.balance,

    marginUsed:
      finite(value.marginUsed) ? value.marginUsed : null,

    positions: numericMap(value.positions),
    averagePrices: numericMap(value.averagePrices),

    stockPositions: numericMap(value.stockPositions),
    stockAveragePrices: numericMap(value.stockAveragePrices),

    spotPositionFacts: detailMap(value.spotPositionFacts),
    spotRiskSettings: detailMap(value.spotRiskSettings),

    futuresPositions: rows(value.futuresPositions),

    globalFuturesPendingOrders:
      rows(value.globalFuturesPendingOrders),

    pendingLimitOrder: orders(value.pendingLimitOrder),

    pendingFuturesLimitOrder:
      orders(value.pendingFuturesLimitOrder),

    pendingCoinbaseFuturesLimitOrder:
      orders(value.pendingCoinbaseFuturesLimitOrder),

    partial,
  };
}

export function readGabyAccountSnapshot(
  userId: string | null | undefined
) {
  if (!userId || typeof window === "undefined") {
    return undefined;
  }

  try {
    const saved = window.localStorage.getItem(
      `tradenestx-simulator-session-${userId}`
    );

    if (!saved) return undefined;

    return buildGabyAccountSnapshot(JSON.parse(saved))
      ?? undefined;
  } catch {
    return undefined;
  }
}