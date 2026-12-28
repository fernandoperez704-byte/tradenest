export type ValuationMarket =
  | "SPOT"
  | "STOCKS"
  | "FUTURES"
  | "COINBASE_FUTURES"
  | "GLOBAL_FUTURES";

export type PortfolioQuotes = Partial<
  Record<
    ValuationMarket,
    Record<string, number | null | undefined>
  >
>;

type PositionValuation = {
  marketMode: ValuationMarket;
  symbol: string;
  side: "LONG" | "SHORT";
  quantity: number;
  entryPrice: number | null;
  referencePrice: number | null;
  priceChangePerUnit: number | null;
  marketValue: number | null;
  notionalExposure: number | null;
  allocatedMargin: number | null;
  grossUnrealizedPnl: number | null;
  grossReturnPercent: number | null;
};

function record(value: unknown): value is Record<string, unknown> {
  return !!value &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function positive(value: unknown): value is number {
  return finite(value) && value > 0;
}

function numberOrNull(value: number) {
  return Number.isFinite(value) ? value : null;
}

function sum(values: (number | null)[]) {
  if (values.some(value => value === null)) return null;

  return numberOrNull(
    values.reduce<number>(
      (total, value) => total + (value ?? 0),
      0
    )
  );
}

export function calculatePracticePortfolioValuation(
  input: unknown,
  quotes: PortfolioQuotes
) {
  if (!record(input) || !finite(input.balance)) {
    return {
      available: false as const,
      reason: "Invalid practice account snapshot.",
    };
  }

  const positions: PositionValuation[] = [];
  let holdingsComplete = input.partial !== true;
  let futuresComplete = true;

  function getPrice(mode: ValuationMarket, symbol: string) {
    const prices = quotes[mode];

    if (
      !prices ||
      !Object.prototype.hasOwnProperty.call(prices, symbol)
    ) {
      return null;
    }

    return positive(prices[symbol])
      ? prices[symbol]
      : null;
  }

  function addHoldings(
    mode: "SPOT" | "STOCKS",
    holdings: unknown,
    entries: unknown
  ) {
    if (!record(holdings)) {
      holdingsComplete = false;
      return;
    }

    for (const [symbol, quantity] of Object.entries(holdings)) {
      if (quantity === 0) continue;

      if (!positive(quantity)) {
        holdingsComplete = false;
        continue;
      }

      const entryValue = record(entries)
        ? entries[symbol]
        : null;

      const entryPrice = positive(entryValue)
        ? entryValue
        : null;

      const referencePrice = getPrice(mode, symbol);

      const marketValue = referencePrice !== null
        ? numberOrNull(referencePrice * quantity)
        : null;

      const priceChangePerUnit =
        referencePrice !== null && entryPrice !== null
          ? numberOrNull(referencePrice - entryPrice)
          : null;

      const grossUnrealizedPnl =
        priceChangePerUnit !== null
          ? numberOrNull(priceChangePerUnit * quantity)
          : null;

      positions.push({
        marketMode: mode,
        symbol,
        side: "LONG",
        quantity,
        entryPrice,
        referencePrice,
        priceChangePerUnit,
        marketValue,
        notionalExposure: marketValue,
        allocatedMargin: null,
        grossUnrealizedPnl,
        grossReturnPercent:
          priceChangePerUnit !== null && entryPrice !== null
            ? numberOrNull(
                (priceChangePerUnit / entryPrice) * 100
              )
            : null,
      });
    }
  }

  addHoldings(
    "SPOT",
    input.positions,
    input.averagePrices
  );

  addHoldings(
    "STOCKS",
    input.stockPositions,
    input.stockAveragePrices
  );

  if (!Array.isArray(input.futuresPositions)) {
    futuresComplete = false;
  } else {
    for (const position of input.futuresPositions) {
      if (!record(position)) {
        futuresComplete = false;
        continue;
      }

      const mode = position.marketMode ?? "FUTURES";

      if (
        mode !== "FUTURES" &&
        mode !== "COINBASE_FUTURES" &&
        mode !== "GLOBAL_FUTURES"
      ) {
        futuresComplete = false;
        continue;
      }

      const symbol = mode === "GLOBAL_FUTURES"
        ? position.symbol
        : position.coin;

      if (
        typeof symbol !== "string" ||
        !positive(position.quantity) ||
        !positive(position.entryPrice) ||
        (
          position.side !== "LONG" &&
          position.side !== "SHORT"
        )
      ) {
        futuresComplete = false;
        continue;
      }

      const referencePrice = getPrice(mode, symbol);

      const allocatedMargin = positive(position.margin)
        ? position.margin
        : null;

      const priceChangePerUnit =
        referencePrice !== null
          ? numberOrNull(
              referencePrice - position.entryPrice
            )
          : null;

      const direction = position.side === "LONG" ? 1 : -1;

      const grossUnrealizedPnl =
        priceChangePerUnit !== null
          ? numberOrNull(
              direction *
              priceChangePerUnit *
              position.quantity
            )
          : null;

      positions.push({
        marketMode: mode,
        symbol,
        side: position.side,
        quantity: position.quantity,
        entryPrice: position.entryPrice,
        referencePrice,
        priceChangePerUnit,

        // Futures notional is exposure, not equity.
        marketValue: null,

        notionalExposure:
          referencePrice !== null
            ? numberOrNull(
                referencePrice * position.quantity
              )
            : null,

        allocatedMargin,
        grossUnrealizedPnl,

        grossReturnPercent:
          grossUnrealizedPnl !== null &&
          allocatedMargin !== null
            ? numberOrNull(
                (grossUnrealizedPnl / allocatedMargin) * 100
              )
            : null,
      });
    }
  }

  const spot = positions.filter(
    item => item.marketMode === "SPOT"
  );

  const stocks = positions.filter(
    item => item.marketMode === "STOCKS"
  );

  const futures = positions.filter(
    item =>
      item.marketMode !== "SPOT" &&
      item.marketMode !== "STOCKS"
  );

  const spotValue = record(input.positions)
    ? sum(spot.map(item => item.marketValue))
    : null;

  const stockValue = record(input.stockPositions)
    ? sum(stocks.map(item => item.marketValue))
    : null;

  const allocatedFuturesMargin = futuresComplete
    ? sum(futures.map(item => item.allocatedMargin))
    : null;

  const futuresUnrealizedPnl = futuresComplete
    ? sum(futures.map(item => item.grossUnrealizedPnl))
    : null;

  const reportedMarginUsed =
    finite(input.marginUsed) && input.marginUsed >= 0
      ? input.marginUsed
      : null;

  // Do not publish combined equity if margin does not reconcile.
  const marginReconciled =
    allocatedFuturesMargin !== null &&
    reportedMarginUsed !== null &&
    Math.abs(
      allocatedFuturesMargin - reportedMarginUsed
    ) <= 0.01;

  const equity =
    holdingsComplete &&
    futuresComplete &&
    marginReconciled
      ? sum([
          input.balance,
          spotValue,
          stockValue,
          allocatedFuturesMargin,
          futuresUnrealizedPnl,
        ])
      : null;

  return {
    available: true as const,
    balance: input.balance,

    positions,

    spotValue,
    stockValue,
    allocatedFuturesMargin,
    reportedMarginUsed,
    marginReconciled,
    futuresUnrealizedPnl,

    grossUnrealizedPnl:
      holdingsComplete && futuresComplete
        ? sum(positions.map(item => item.grossUnrealizedPnl))
        : null,

    combinedGrossEquity: equity,
    complete: equity !== null,

    // Existing entry charges are reflected in practice cash.
    // Future exit fees are not estimated by this calculation.
    includesEstimatedExitFees: false,
  };
}