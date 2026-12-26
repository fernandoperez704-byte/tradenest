export function calculateCoinbaseFuturesMarginAllocation(input: {
  allocatedMargin: number;
  requiredMargin: number;
  availableBalance: number;
  positionSize: number;
}) {
  const {
    allocatedMargin,
    requiredMargin,
    availableBalance,
    positionSize,
  } = input;

  if (
    ![
      allocatedMargin,
      requiredMargin,
      availableBalance,
      positionSize,
    ].every(Number.isFinite) ||
    allocatedMargin < 0 ||
    requiredMargin <= 0 ||
    positionSize <= 0
  ) {
    return null;
  }

  const requiredDifference =
    requiredMargin - allocatedMargin;

  const marginAdjustment =
    requiredDifference > 0
      ? Math.min(
          requiredDifference,
          Math.max(0, availableBalance)
        )
      : requiredDifference;

  const nextAllocatedMargin =
    allocatedMargin + marginAdjustment;

  const nextAvailableBalance =
    availableBalance - marginAdjustment;

  const marginShortfall =
    Math.max(0, requiredMargin - nextAllocatedMargin);

  const allocatedMarginRate =
    nextAllocatedMargin / positionSize;

  const effectiveLeverage =
    nextAllocatedMargin > 0
      ? positionSize / nextAllocatedMargin
      : null;

  if (
    ![
      nextAllocatedMargin,
      nextAvailableBalance,
      marginShortfall,
      allocatedMarginRate,
    ].every(Number.isFinite) ||
    (effectiveLeverage !== null &&
      !Number.isFinite(effectiveLeverage))
  ) {
    return null;
  }

  return {
    allocatedMargin: nextAllocatedMargin,
    requiredMargin,
    availableBalance: nextAvailableBalance,
    marginAdjustment,
    marginShortfall,
    allocatedMarginRate,
    effectiveLeverage,
    marginCall: marginShortfall > 0.00000001,
  };
}