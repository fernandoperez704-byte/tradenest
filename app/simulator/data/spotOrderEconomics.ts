export type SpotOrderType = "MARKET" | "LIMIT";

export const SPOT_MAKER_FEE_RATE = 0.005;
export const SPOT_TAKER_FEE_RATE = 0.009;

export function isPositiveOrderNumber(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

export function getSpotOrderFeeRate(
  orderType: SpotOrderType
) {
  return orderType === "LIMIT"
    ? SPOT_MAKER_FEE_RATE
    : SPOT_TAKER_FEE_RATE;
}

export function getSpotOrderPrice(
  orderType: SpotOrderType,
  currentPrice: number | null | undefined,
  limitPrice: number | ""
) {
  const price =
    orderType === "LIMIT" ? limitPrice : currentPrice;

  return isPositiveOrderNumber(price) ? price : null;
}

export function getMaxSpotBuyAmount(
  balance: number,
  orderType: SpotOrderType
) {
  if (!isPositiveOrderNumber(balance)) return 0;

  const rawMax =
    balance / (1 + getSpotOrderFeeRate(orderType));

  return Math.floor(rawMax * 100) / 100;
}

export function calculateSpotBuyOrder(
  amount: number | "",
  price: number | null | undefined,
  orderType: SpotOrderType
) {
  if (
    !isPositiveOrderNumber(amount) ||
    !isPositiveOrderNumber(price)
  ) {
    return null;
  }

  const feeRate = getSpotOrderFeeRate(orderType);
  const quantity = amount / price;
  const entryFee = amount * feeRate;
  const totalRequired = amount + entryFee;

  const breakEvenPrice =
    totalRequired /
    (quantity * (1 - SPOT_TAKER_FEE_RATE));

  if (
    ![quantity, totalRequired, breakEvenPrice].every(
      isPositiveOrderNumber
    )
  ) {
    return null;
  }

  return {
    price,
    quantity,
    notional: amount,
    feeRate,
    entryFee,
    totalRequired,
    breakEvenPrice,
  };
}

export function calculateSpotSale(
  quantity: number,
  price: number,
  feeRate: number
) {
  if (
    !isPositiveOrderNumber(quantity) ||
    !isPositiveOrderNumber(price) ||
    !Number.isFinite(feeRate) ||
    feeRate < 0 ||
    feeRate >= 1
  ) {
    return null;
  }

  const grossProceeds = quantity * price;
  const exitFee = grossProceeds * feeRate;
  const netProceeds = grossProceeds - exitFee;

  if (
    !isPositiveOrderNumber(grossProceeds) ||
    !isPositiveOrderNumber(netProceeds)
  ) {
    return null;
  }

  return {
    price,
    quantity,
    feeRate,
    grossProceeds,
    exitFee,
    netProceeds,
  };
}

export function calculateSpotSellOrder(
  amount: number | "",
  price: number | null | undefined,
  ownedQuantity: number,
  orderType: SpotOrderType,
  sellAll = false
) {
  if (
    !isPositiveOrderNumber(price) ||
    !isPositiveOrderNumber(ownedQuantity)
  ) {
    return null;
  }

  if (!sellAll && !isPositiveOrderNumber(amount)) {
    return null;
  }

  const quantity = sellAll
    ? ownedQuantity
    : Number(amount) / price;

  if (quantity > ownedQuantity) {
    return null;
  }

  return calculateSpotSale(
    quantity,
    price,
    getSpotOrderFeeRate(orderType)
  );
}

export function buildSpotOrderPreview({
  side,
  orderType,
  amount,
  currentPrice,
  limitPrice,
  balance,
  ownedQuantity,
  sellAll,
  takeProfit,
  stopLoss,
}: {
  side: "BUY" | "SELL";
  orderType: SpotOrderType;
  amount: number | "";
  currentPrice: number | null | undefined;
  limitPrice: number | "";
  balance: number;
  ownedQuantity: number;
  sellAll: boolean;
  takeProfit: number | "";
  stopLoss: number | "";
}) {
  const isBuy = side === "BUY";

  const orderPrice = getSpotOrderPrice(
    orderType,
    currentPrice,
    limitPrice
  );

  const estimatedExecutionPrice =
    orderType === "LIMIT" &&
    orderPrice !== null &&
    isPositiveOrderNumber(currentPrice) &&
    (isBuy
      ? currentPrice <= orderPrice
      : currentPrice >= orderPrice)
      ? currentPrice
      : orderPrice;

  const buyOrder = calculateSpotBuyOrder(
    amount,
    estimatedExecutionPrice,
    orderType
  );

  const sellOrder = calculateSpotSellOrder(
    amount,
    orderPrice,
    ownedQuantity,
    orderType,
    sellAll
  );

  const sale =
    sellOrder &&
    isPositiveOrderNumber(estimatedExecutionPrice)
      ? calculateSpotSale(
          sellOrder.quantity,
          estimatedExecutionPrice,
          sellOrder.feeRate
        )
      : null;

  const maxBuy = getMaxSpotBuyAmount(balance, orderType);

  const maxSell =
    isPositiveOrderNumber(orderPrice) &&
    isPositiveOrderNumber(ownedQuantity)
      ? orderPrice * ownedQuantity
      : 0;

  const displayedAmount =
    !isBuy && sellAll
      ? maxSell > 0
        ? Number(maxSell.toPrecision(12))
        : ""
      : amount;

  const validRiskSettings =
    (takeProfit === "" || isPositiveOrderNumber(takeProfit)) &&
    (stopLoss === "" || isPositiveOrderNumber(stopLoss));

  const canSubmit =
    isPositiveOrderNumber(currentPrice) &&
    (
      isBuy
        ? !!buyOrder &&
          Number.isFinite(balance) &&
          balance >= buyOrder.totalRequired &&
          validRiskSettings
        : !!sale
    );

  return {
    isBuy,
    orderPrice,
    estimatedExecutionPrice,
    buyOrder,
    sale,
    maxBuy,
    maxSell,
    displayedAmount,
    canSubmit,
  };
}