import type {
  GabyAutoTradeDecision,
} from "./gabyAutoTrader";

export const GABY_AUTO_TRADE_SYMBOLS = [
  "BTC",
  "ETH",
  "SOL",
  "XRP",
  "DOGE",
  "ADA",
  "BNB",
  "LINK",
  "AVAX",
  "SUI",
  "HBAR",
  "LTC",
  "BCH",
  "DOT",
  "AAVE",
  "NEAR",
  "SHIB",
  "PEPE",
] as const;

export type GabyAutoTradeScannerSymbol =
  (typeof GABY_AUTO_TRADE_SYMBOLS)[number];

export type GabyAutoTradeScanResult = {
  symbol: GabyAutoTradeScannerSymbol;
  decision: GabyAutoTradeDecision;
  valid: boolean;
  alignment: string;
  netRiskRewardRatio: number | null;
  reason: string;
};

export function rankGabyAutoTradeSetups(
  results: GabyAutoTradeScanResult[]
) {
  const validResults = results.filter(
    (result) =>
      result.valid &&
      result.decision.action !== "NO_TRADE" &&
      result.netRiskRewardRatio !== null &&
      Number.isFinite(result.netRiskRewardRatio) &&
      result.netRiskRewardRatio > 0
  );

  const gravityRank: Record<string, number> = {
    ALIGNED: 2,
    NEUTRAL: 1,
    CONFLICTING: 0,
  };

  return validResults.sort((a, b) => {
    const gravityDifference =
      (gravityRank[b.alignment] ?? 0) -
      (gravityRank[a.alignment] ?? 0);

    if (gravityDifference !== 0) {
      return gravityDifference;
    }

    const rewardDifference =
      (b.netRiskRewardRatio ?? 0) -
      (a.netRiskRewardRatio ?? 0);

    if (rewardDifference !== 0) {
      return rewardDifference;
    }

    return (
      GABY_AUTO_TRADE_SYMBOLS.indexOf(a.symbol) -
      GABY_AUTO_TRADE_SYMBOLS.indexOf(b.symbol)
    );
  });
}
