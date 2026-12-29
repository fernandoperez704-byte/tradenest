export type GabyChartCommand = {
  action: "SHOW" | "PIN" | "REMOVE" | "CLEAR" | "NONE" | "SET_TIMEFRAME";

  timeframe?: string;

  target?:
    | "SUPPORT"
    | "RESISTANCE"
    | "BOTH"
    | "TRENDLINE"
    | "TIMEFRAME";

  count?: number;

  persistent?: boolean;
};