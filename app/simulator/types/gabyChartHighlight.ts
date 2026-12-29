export type GabyDrawingColor =
  | "cyan"
  | "green"
  | "red"
  | "amber"
  | "white"
  | "muted"
  | "violet"
  | "blue";

export type GabyChartPoint = {
  time: number;
  price: number;
  futureBars?: number;
};

export type GabyChartDrawing = (
  | {
      kind: "PATH";
      points: GabyChartPoint[];
      color: GabyDrawingColor;
      dashed?: boolean;
      arrow?: boolean;
      label?: string;
    }
  | {
      kind: "ZONE";
      start: GabyChartPoint;
      end: GabyChartPoint;
      color: GabyDrawingColor;
      label?: string;
    }
  | {
      kind: "PRICE_ZONE";
      low: number;
      high: number;
      color: GabyDrawingColor;
      label?: string;
    }
  | {
      kind: "LEVEL";
      price: number;
      color: GabyDrawingColor;
      dashed?: boolean;
      label?: string;
    }
  | {
      kind: "LABEL";
      point: GabyChartPoint;
      color: GabyDrawingColor;
      text: string;
    }
  | {
      kind: "MARKER";
      point: GabyChartPoint;
      color: GabyDrawingColor;
      label?: string;
    }
  | {
      kind: "CANDLE_HIGHLIGHT";
      point: GabyChartPoint;
      open: number;
      high: number;
      low: number;
      close: number;
      color: GabyDrawingColor;
      label?: string;
    }
) & {
  role?: "GENERAL" | "SUPPORT" | "RESISTANCE";
};

export type GabyChartHighlight = (
  | {
      id: string;
      type: "DYNAMIC";
      drawing: GabyChartDrawing;
    }
  | {
      id: string;
      type: "SUPPORT" | "RESISTANCE";
      low: number;
      high: number;
    }
  | {
      id: string;
      type: "TRENDLINE";
      direction: "BULLISH" | "BEARISH";
      upper: {
        startTime: number;
        startPrice: number;
        endTime: number;
        endPrice: number;
      };
      lower: {
        startTime: number;
        startPrice: number;
        endTime: number;
        endPrice: number;
      };
    }
  | {
      id: string;
      type: "CANDLE";
      time: number;
      high: number;
      low: number;
      reason?: string;
    }
  | {
      id: string;
      type: "SCENARIO_ARROW";
      direction: "UP" | "DOWN";
      startTime: number;
      startPrice: number;
      endTime: number;
      targetPrice: number;
      label?: string;
    }
  | {
      id: string;
      type: "AREA";
      startTime?: number;
      endTime?: number;
      low: number;
      high: number;
      label?: string;
    }
) & {
  chartKey?: string;
};