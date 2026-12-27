export function formatPortfolioMoney(
  value: unknown,
  decimals = 2
): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return `${value < 0 ? "-" : ""}$${Math.abs(value).toLocaleString(
    undefined,
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: decimals,
    }
  )}`;
}

export function formatPortfolioPrice(value: unknown): string {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return "—";
  }

  const decimals =
    value >= 1000 ? 2 :
    value >= 1 ? 4 :
    value >= 0.01 ? 6 :
    Math.min(
      12,
      Math.max(8, 3 - Math.floor(Math.log10(value)))
    );

  return formatPortfolioMoney(value, decimals);
}

export function formatPortfolioQuantity(value: unknown): string {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return "—";
  }

  return value.toLocaleString(undefined, {
    maximumFractionDigits:
      value >= 1 ? 6 :
      value >= 0.0001 ? 8 : 12,
  });
}