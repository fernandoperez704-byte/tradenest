export const GABY_DIAGRAM_COLORS = {
  cyan: "#22d3ee",
  green: "#34d399",
  red: "#f87171",
  amber: "#fbbf24",
  white: "#f4f4f5",
  muted: "#94a3b8",
  violet: "#a78bfa",
  blue: "#60a5fa",
} as const;

type DiagramColor = keyof typeof GABY_DIAGRAM_COLORS;

type StrokeStyle = {
  color: DiagramColor;
  strokeWidth: number;
  dashed: boolean;
  arrow: boolean;
};

export type GabyDiagramElement =
  | ({
      type: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    } & StrokeStyle)
  | ({
      type: "polyline";
      points: [number, number][];
    } & StrokeStyle)
  | {
      type: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      color: DiagramColor;
      filled: boolean;
    }
  | {
      type: "circle";
      x: number;
      y: number;
      radius: number;
      color: DiagramColor;
      filled: boolean;
    }
  | {
      type: "text";
      x: number;
      y: number;
      text: string;
      color: DiagramColor;
      size: number;
      align: "left" | "center" | "right";
    }
  | {
      type: "candle";
      x: number;
      open: number;
      high: number;
      low: number;
      close: number;
      width: number;
    };

export type GabyPriceChart = {
  title: string;
  caption: string;
  prices: number[];

  segments: Array<{
    from: number;
    to: number;
    color: DiagramColor;
  }>;

  levels: Array<{
    price: number;
    label: string;
    color: DiagramColor;
  }>;

  annotations: Array<{
    index: number;
    label: string;
    color: DiagramColor;
  }>;
};

export type GabyPriceScale =
  | "SHARED"
  | "INDEPENDENT"
  | "PERCENTAGE";

export type GabyDiagram = {
  elements: GabyDiagramElement[];
  priceCharts?: GabyPriceChart[];
  priceScale?: GabyPriceScale;
};

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function inRange(
  value: unknown,
  min: number,
  max: number
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  );
}

function getColor(value: unknown): DiagramColor {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(
      GABY_DIAGRAM_COLORS,
      value
    )
  )
    ? (value as DiagramColor)
    : "cyan";
}

function validateElement(
  value: unknown
): GabyDiagramElement | null {
  if (!isObject(value)) return null;

  const color = getColor(value.color);

  const style: StrokeStyle = {
    color,
    strokeWidth: inRange(value.strokeWidth, 1, 10)
      ? value.strokeWidth
      : 2,
    dashed: value.dashed === true,
    arrow: value.arrow === true,
  };

  switch (value.type) {
    case "line": {
      const { x1, y1, x2, y2 } = value;

      if (
        !inRange(x1, 0, 1000) ||
        !inRange(x2, 0, 1000) ||
        !inRange(y1, 0, 560) ||
        !inRange(y2, 0, 560)
      ) {
        return null;
      }

      return {
        type: "line",
        x1,
        y1,
        x2,
        y2,
        ...style,
      };
    }

    case "polyline": {
      if (
        !Array.isArray(value.points) ||
        value.points.length < 2 ||
        value.points.length > 120 ||
        !value.points.every(
          (point) =>
            Array.isArray(point) &&
            point.length === 2 &&
            inRange(point[0], 0, 1000) &&
            inRange(point[1], 0, 560)
        )
      ) {
        return null;
      }

      return {
        type: "polyline",
        points: value.points as [number, number][],
        ...style,
      };
    }

    case "rect": {
      const { x, y, width, height } = value;

      if (
        !inRange(x, 0, 1000) ||
        !inRange(y, 0, 560) ||
        !inRange(width, 1, 1000) ||
        !inRange(height, 1, 560) ||
        x + width > 1000 ||
        y + height > 560
      ) {
        return null;
      }

      return {
        type: "rect",
        x,
        y,
        width,
        height,
        color,
        filled: value.filled === true,
      };
    }

    case "circle": {
      const { x, y, radius } = value;

      if (
        !inRange(x, 0, 1000) ||
        !inRange(y, 0, 560) ||
        !inRange(radius, 1, 100) ||
        x - radius < 0 ||
        x + radius > 1000 ||
        y - radius < 0 ||
        y + radius > 560
      ) {
        return null;
      }

      return {
        type: "circle",
        x,
        y,
        radius,
        color,
        filled: value.filled === true,
      };
    }

    case "text": {
      const { x, y, text } = value;

      if (
        !inRange(x, 0, 1000) ||
        !inRange(y, 0, 560) ||
        typeof text !== "string" ||
        !text.trim() ||
        text.length > 120
      ) {
        return null;
      }

      return {
        type: "text",
        x,
        y,
        text: text.trim(),
        color: getColor(value.color ?? "white"),
        size: inRange(value.size, 12, 36)
          ? value.size
          : 18,
        align:
          value.align === "left" ||
          value.align === "right"
            ? value.align
            : "center",
      };
    }

    case "candle": {
      const { x, open, high, low, close, width } =
        value;

      if (
        !inRange(x, 0, 1000) ||
        !inRange(open, 0, 560) ||
        !inRange(high, 0, 560) ||
        !inRange(low, 0, 560) ||
        !inRange(close, 0, 560) ||
        !inRange(width, 2, 80) ||
        high > Math.min(open, close) ||
        low < Math.max(open, close) ||
        x - width / 2 < 0 ||
        x + width / 2 > 1000
      ) {
        return null;
      }

      return {
        type: "candle",
        x,
        open,
        high,
        low,
        close,
        width,
      };
    }

    default:
      return null;
  }
}

function validatePriceChart(
  value: unknown
): GabyPriceChart | null {
  if (!isObject(value)) return null;

  const { title, prices } = value;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    !Array.isArray(prices) ||
    prices.length < 3 ||
    prices.length > 60 ||
    !prices.every((price) =>
      inRange(price, 0, 1000000000000)
    )
  ) {
    return null;
  }

  const segments: GabyPriceChart["segments"] = [];
  const levels: GabyPriceChart["levels"] = [];
  const annotations: GabyPriceChart["annotations"] = [];

  const rawSegments = value.segments ?? [];
  const rawLevels = value.levels ?? [];
  const rawAnnotations = value.annotations ?? [];

  if (
    !Array.isArray(rawSegments) ||
    rawSegments.length > 12 ||
    !Array.isArray(rawLevels) ||
    rawLevels.length > 6 ||
    !Array.isArray(rawAnnotations) ||
    rawAnnotations.length > 8
  ) {
    return null;
  }

  for (const item of rawSegments) {
    if (!isObject(item)) return null;

    const { from, to } = item;

    if (
      !inRange(from, 0, prices.length - 1) ||
      !inRange(to, 0, prices.length - 1) ||
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      to <= from
    ) {
      return null;
    }

    segments.push({
      from,
      to,
      color: getColor(item.color),
    });
  }

  for (const item of rawLevels) {
    if (!isObject(item)) return null;

    if (
      !inRange(item.price, 0, 1000000000000) ||
      typeof item.label !== "string" ||
      !item.label.trim()
    ) {
      return null;
    }

    levels.push({
      price: item.price,
      label: item.label.slice(0, 60),
      color: getColor(item.color),
    });
  }

  for (const item of rawAnnotations) {
    if (!isObject(item)) return null;

    if (
      !inRange(item.index, 0, prices.length - 1) ||
      !Number.isInteger(item.index) ||
      typeof item.label !== "string" ||
      !item.label.trim()
    ) {
      return null;
    }

    annotations.push({
      index: item.index,
      label: item.label.slice(0, 80),
      color: getColor(item.color),
    });
  }

  return {
    title: title.trim().slice(0, 100),
    caption:
      typeof value.caption === "string"
        ? value.caption.trim().slice(0, 200)
        : "",
    prices,
    segments,
    levels,
    annotations,
  };
}

export function validateGabyDiagram(
  value: unknown
): GabyDiagram | null {
  if (!isObject(value)) return null;

  if (
    Array.isArray(value.priceCharts) &&
    value.priceCharts.length > 0
  ) {
    if (
      value.priceCharts.length > 3 ||
      (
        value.elements !== undefined &&
        (
          !Array.isArray(value.elements) ||
          value.elements.length > 0
        )
      )
    ) {
      return null;
    }

    const priceCharts: GabyPriceChart[] = [];

    for (const item of value.priceCharts) {
      const chart = validatePriceChart(item);

      if (!chart) return null;

      priceCharts.push(chart);
    }

    const priceScale =
      value.priceScale ??
      (priceCharts.length > 1 ? "INDEPENDENT" : "SHARED");

    if (
      priceScale !== "SHARED" &&
      priceScale !== "INDEPENDENT" &&
      priceScale !== "PERCENTAGE"
    ) {
      return null;
    }

    if (priceScale === "PERCENTAGE") {
      for (const chart of priceCharts) {
        const initialPrice = chart.prices[0];

        if (initialPrice <= 0) return null;

        const values = [
          ...chart.prices,
          ...chart.levels.map(level => level.price),
        ];

        if (values.some(price => {
          const change = (price / initialPrice - 1) * 100;

          return (
            !Number.isFinite(change) ||
            Math.abs(change) > 1000000000000
          );
        })) {
          return null;
        }
      }
    }

    return {
      elements: [],
      priceCharts,
      priceScale,
    };
  }

  if (
    !Array.isArray(value.elements) ||
    value.elements.length === 0 ||
    value.elements.length > 100
  ) {
    return null;
  }

  const elements: GabyDiagramElement[] = [];

  for (const item of value.elements) {
    const element = validateElement(item);

    if (!element) return null;

    elements.push(element);
  }

  return { elements };
}