export type GabyChartCommand = {
  action:
    | "SHOW"
    | "PIN"
    | "REMOVE"
    | "CLEAR"
    | "NONE"
    | "SET_TIMEFRAME"
    | "SET_INDICATOR_PANEL"
    | "GO_LIVE"
    | "SET_DRAWING_TOOL"
    | "SET_ENGINES";

  tool?: GabyDrawingTool | null;
  engines?: GabyChartEngine[];

  panel?: "VOLUME" | "RSI";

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


export const GABY_DRAWING_TOOLS = [
  "Horizontal Line",
  "Trend Line",
  "Fibonacci Retracement",
  "Price Range Measurement",
] as const;

export const GABY_CHART_ENGINES = [
  "trendBias",
  "riskZone",
  "entryQuality",
  "tradeManagement",
] as const;

export type GabyDrawingTool =
  typeof GABY_DRAWING_TOOLS[number];

export type GabyChartEngine =
  typeof GABY_CHART_ENGINES[number];

export function isGabyDrawingTool(
  value: unknown
): value is GabyDrawingTool {
  return typeof value === "string" &&
    (GABY_DRAWING_TOOLS as readonly string[]).includes(value);
}

export function validateGabyEngineSelection(
  value: unknown
): GabyChartEngine[] | null {
  if (!Array.isArray(value) || value.length > 3) {
    return null;
  }

  if (
    !value.every(
      (engine) =>
        typeof engine === "string" &&
        (GABY_CHART_ENGINES as readonly string[]).includes(engine)
    ) ||
    new Set(value).size !== value.length
  ) {
    return null;
  }

  return [...value] as GabyChartEngine[];
}

export function validateGabyToolbarCommand(value: unknown) {
  if (!value || typeof value !== "object") return null;

  const command = value as Record<string, unknown>;

  if (command.action === "SET_DRAWING_TOOL") {
    if (
      command.tool !== null &&
      !isGabyDrawingTool(command.tool)
    ) return null;

    return {
      action: "SET_DRAWING_TOOL" as const,
      tool: command.tool,
    };
  }

  if (command.action === "SET_ENGINES") {
    const engines = validateGabyEngineSelection(command.engines);

    if (!engines) return null;

    return {
      action: "SET_ENGINES" as const,
      engines,
    };
  }

  return null;
}
