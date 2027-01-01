"use client";

import { useId } from "react";

import {
  GABY_DIAGRAM_COLORS,
  validateGabyDiagram,
  type GabyDiagram,
  type GabyPriceChart,
  type GabyPriceScale,
} from "@/lib/gaby/core/gabyDiagram";

type MarketVisualMetadata = {
  timestamps: number[];
  timeframe: string;
  latestCandleMayBeIncomplete: boolean;
};

type Props = {
  diagram: GabyDiagram;
  title: string;
  marketData?: MarketVisualMetadata;
};

function DynamicPriceCharts({
  charts,
  priceScale,
  marketData,
}: {
  charts: GabyPriceChart[];
  priceScale: GabyPriceScale;
  marketData?: MarketVisualMetadata;
}) {
  const timestamps = marketData?.timestamps;

  if (
    marketData &&
    (
      !Array.isArray(timestamps) ||
      timestamps.length < 3 ||
      charts.some(chart =>
        chart.prices.length !== timestamps.length
      ) ||
      !timestamps.every((time, index) =>
        Number.isSafeInteger(time) &&
        time > 0 &&
        time <= 8640000000000000 &&
        (index === 0 || time > timestamps[index - 1])
      )
    )
  ) {
    return null;
  }

  const formatTime = (time: number) =>
    new Date(time).toLocaleString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  const toScaleValue = (
    chart: GabyPriceChart,
    price: number
  ) =>
    priceScale === "PERCENTAGE"
      ? (price / chart.prices[0] - 1) * 100
      : price;

  const chartValues = (chart: GabyPriceChart) => [
    ...chart.prices.map(price =>
      toScaleValue(chart, price)
    ),
    ...chart.levels.map(level =>
      toScaleValue(chart, level.price)
    ),
  ];

  function calculateBounds(values: number[]) {
    const min = Math.min(...values);
    const max = Math.max(...values);

    const padding =
      max > min
        ? (max - min) * 0.12
        : Math.max(
            Math.abs(max) * 0.05,
            max === 0 ? 1 : Number.MIN_VALUE
          );

    return {
      minimum:
        priceScale === "PERCENTAGE"
          ? Math.max(-100, min - padding)
          : Math.max(0, min - padding),

      maximum: max + padding,
    };
  }

  const sharedBounds = calculateBounds(
    charts.flatMap(chartValues)
  );

  const left = 92;
  const right = priceScale === "PERCENTAGE" ? 408 : 460;
  const top = 20;
  const bottom = 245;

  const formatPrice = (price: number) =>
    price.toLocaleString("en-US", {
      maximumSignificantDigits: 6,
      notation: price >= 1000000 ? "compact" : "standard",
    });



  return (
    <div
      className={`mt-4 grid gap-4 ${
        charts.length === 3
          ? "grid-cols-1 lg:grid-cols-3"
          : charts.length === 2
            ? "grid-cols-1 md:grid-cols-2"
            : "grid-cols-1"
      }`}
    >
      <p className="col-span-full text-xs text-zinc-400">
        {marketData
          ? `Verified ${marketData.timeframe} candle closes · UTC`
          : "Illustrative price paths"} · {
          priceScale === "PERCENTAGE"
            ? "Actual prices and shared percentage change from first point"
            : priceScale === "INDEPENDENT"
              ? "Independent price axes (compare structure)"
              : "Shared price axis"
        }
      </p>

      {marketData?.latestCandleMayBeIncomplete && (
        <p className="col-span-full text-xs text-zinc-400">
          Latest displayed candle may still be forming.
        </p>
      )}

      {charts.map((chart, chartIndex) => {
        const { minimum, maximum } =
          priceScale === "INDEPENDENT"
            ? calculateBounds(chartValues(chart))
            : sharedBounds;

        const axisInterval = (maximum - minimum) / 4;

        const percentageDecimals = Math.min(
          8,
          Math.max(2, Math.ceil(-Math.log10(axisInterval)) + 1)
        );

        const formatAxisValue = (value: number) =>
          priceScale === "PERCENTAGE"
            ? `${value.toLocaleString("en-US", {
                maximumFractionDigits: percentageDecimals,
                notation:
                  Math.abs(value) >= 100000 ? "compact" : "standard",
              })}%`
            : formatPrice(value);

        const yValue = (value: number) =>
          bottom -
          ((value - minimum) / (maximum - minimum)) *
            (bottom - top);

        const y = (price: number) =>
          yValue(toScaleValue(chart, price));

        const x = (index: number) =>
          left +
          (
            timestamps
              ? (timestamps[index] - timestamps[0]) /
                (timestamps[timestamps.length - 1] - timestamps[0])
              : index / (chart.prices.length - 1)
          ) * (right - left);

        return (
          <div
            key={chartIndex}
            className="min-w-0 rounded-xl border border-white/10 bg-[color:var(--tnx-simulator-control,#0b1120)] p-3"
          >
            <h3 className="text-center text-base font-semibold text-white">
              {chart.title}
            </h3>

            <svg
              viewBox="0 0 480 290"
              className="block h-auto w-full"
              role="img"
              aria-label={chart.title}
            >
              {priceScale === "PERCENTAGE" && (
                <g>
                  <text
                    x={left - 8}
                    y={10}
                    textAnchor="end"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    Price
                  </text>

                  <text
                    x={right + 8}
                    y={10}
                    textAnchor="start"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    Change
                  </text>

                  <line
                    x1={right}
                    y1={top}
                    x2={right}
                    y2={bottom}
                    stroke="#475569"
                  />
                </g>
              )}

              {Array.from({ length: 5 }, (_, index) => {
                const price =
                  minimum +
                  ((maximum - minimum) * index) / 4;

                return (
                  <g key={index}>
                    <line
                      x1={left}
                      x2={right}
                      y1={yValue(price)}
                      y2={yValue(price)}
                      stroke="#263345"
                      strokeWidth="1"
                    />

                    <text
                      x={left - 8}
                      y={yValue(price) + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="#94a3b8"
                    >
                      {priceScale === "PERCENTAGE"
                        ? formatPrice(
                            Math.max(
                              0,
                              chart.prices[0] * (1 + price / 100)
                            )
                          )
                        : formatAxisValue(price)}
                    </text>

                    {priceScale === "PERCENTAGE" && (
                      <text
                        x={right + 8}
                        y={yValue(price) + 4}
                        textAnchor="start"
                        fontSize="11"
                        fill="#94a3b8"
                      >
                        {formatAxisValue(price)}
                      </text>
                    )}
                  </g>
                );
              })}

              <line
                x1={left}
                y1={top}
                x2={left}
                y2={bottom}
                stroke="#475569"
              />

              <line
                x1={left}
                y1={bottom}
                x2={right}
                y2={bottom}
                stroke="#475569"
              />

              {chart.levels.map((level, index) => (
                <line
                  key={index}
                  x1={left}
                  x2={right}
                  y1={y(level.price)}
                  y2={y(level.price)}
                  stroke={GABY_DIAGRAM_COLORS[level.color]}
                  strokeDasharray="6 5"
                  strokeWidth="1.5"
                />
              ))}

              {chart.prices.slice(0, -1).map((price, index) => {
                const segment = chart.segments.find(
                  (item) =>
                    index >= item.from &&
                    index < item.to
                );

                return (
                  <line
                    key={index}
                    x1={x(index)}
                    y1={y(price)}
                    x2={x(index + 1)}
                    y2={y(chart.prices[index + 1])}
                    stroke={
                      GABY_DIAGRAM_COLORS[
                        segment?.color ?? "cyan"
                      ]
                    }
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              })}

              {chart.annotations.map((annotation, index) => (
                <g key={index}>
                  <circle
                    cx={x(annotation.index)}
                    cy={y(chart.prices[annotation.index])}
                    r="10"
                    fill={
                      GABY_DIAGRAM_COLORS[annotation.color]
                    }
                    stroke="#0b1120"
                    strokeWidth="2"
                  />

                  <text
                    x={x(annotation.index)}
                    y={y(chart.prices[annotation.index]) + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#0b1120"
                  >
                    {index + 1}
                  </text>
                </g>
              ))}

              {timestamps ? (
                <>
                  <text
                    x={left}
                    y="275"
                    textAnchor="start"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    {formatTime(timestamps[0])}
                  </text>

                  <text
                    x={right}
                    y="275"
                    textAnchor="end"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    {formatTime(timestamps[timestamps.length - 1])}
                  </text>
                </>
              ) : (
                <text
                  x={(left + right) / 2}
                  y="275"
                  textAnchor="middle"
                  fontSize="13"
                  fill="#94a3b8"
                >
                  Time →
                </text>
              )}
            </svg>

            {chart.levels.map((level, index) => (
              <div
                key={index}
                className="mt-2 flex items-center gap-2 text-xs text-zinc-300"
              >
                <span
                  className="w-5 shrink-0 border-t-2 border-dashed"
                  style={{
                    borderColor:
                      GABY_DIAGRAM_COLORS[level.color],
                  }}
                />

                {level.label}: {formatPrice(level.price)}
              </div>
            ))}

            {chart.annotations.map((annotation, index) => (
              <div
                key={index}
                className="mt-2 flex items-start gap-2 text-sm text-zinc-300"
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-black"
                  style={{
                    backgroundColor:
                      GABY_DIAGRAM_COLORS[annotation.color],
                  }}
                >
                  {index + 1}
                </span>

                {annotation.label}
              </div>
            ))}

            {chart.caption && (
              <p className="mt-3 text-sm leading-6 text-zinc-400">
                {chart.caption}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function GabyDynamicVisual({
  diagram,
  title,
  marketData,
}: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const validatedDiagram = validateGabyDiagram(diagram);

  if (!validatedDiagram) return null;

  if (validatedDiagram.priceCharts?.length) {
    return (
      <DynamicPriceCharts
        charts={validatedDiagram.priceCharts}
        priceScale={validatedDiagram.priceScale ?? "SHARED"}
        marketData={marketData}
      />
    );
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-cyan-400/10 bg-[color:var(--tnx-simulator-control,#0b1120)]">
      <svg
        viewBox="0 0 1000 560"
        className="block h-auto w-full min-w-[600px]"
        role="img"
        aria-label={title}
      >
        <title>{title}</title>

        <defs>
          {Object.entries(GABY_DIAGRAM_COLORS).map(
            ([name, color]) => (
              <marker
                key={name}
                id={`${id}-${name}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="14"
                markerHeight="14"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path
                  d="M 0 0 L 10 5 L 0 10 Z"
                  fill={color}
                />
              </marker>
            )
          )}
        </defs>

        <rect
          width="1000"
          height="560"
          fill="#0b1120"
        />

        {validatedDiagram.elements.map((element, index) => {
          switch (element.type) {
            case "line":
              return (
                <line
                  key={index}
                  x1={element.x1}
                  y1={element.y1}
                  x2={element.x2}
                  y2={element.y2}
                  stroke={GABY_DIAGRAM_COLORS[element.color]}
                  strokeWidth={element.strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={
                    element.dashed ? "10 8" : undefined
                  }
                  markerEnd={
                    element.arrow
                      ? `url(#${id}-${element.color})`
                      : undefined
                  }
                />
              );

            case "polyline":
              return (
                <polyline
                  key={index}
                  points={element.points
                    .map(([x, y]) => `${x},${y}`)
                    .join(" ")}
                  fill="none"
                  stroke={GABY_DIAGRAM_COLORS[element.color]}
                  strokeWidth={element.strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={
                    element.dashed ? "10 8" : undefined
                  }
                  markerEnd={
                    element.arrow
                      ? `url(#${id}-${element.color})`
                      : undefined
                  }
                />
              );

            case "rect":
              return (
                <rect
                  key={index}
                  x={element.x}
                  y={element.y}
                  width={element.width}
                  height={element.height}
                  rx="6"
                  stroke={GABY_DIAGRAM_COLORS[element.color]}
                  strokeWidth="1.5"
                  fill={
                    element.filled
                      ? GABY_DIAGRAM_COLORS[element.color]
                      : "none"
                  }
                  fillOpacity={0.15}
                />
              );

            case "circle":
              return (
                <circle
                  key={index}
                  cx={element.x}
                  cy={element.y}
                  r={element.radius}
                  stroke={GABY_DIAGRAM_COLORS[element.color]}
                  strokeWidth="2"
                  fill={
                    element.filled
                      ? GABY_DIAGRAM_COLORS[element.color]
                      : "none"
                  }
                />
              );

            case "text":
              return (
                <text
                  key={index}
                  x={element.x}
                  y={element.y}
                  fill={GABY_DIAGRAM_COLORS[element.color]}
                  fontSize={element.size}
                  fontWeight="500"
                  textAnchor={
                    element.align === "left"
                      ? "start"
                      : element.align === "right"
                        ? "end"
                        : "middle"
                  }
                >
                  {element.text}
                </text>
              );

            case "candle": {
              const color =
                element.close < element.open
                  ? GABY_DIAGRAM_COLORS.green
                  : element.close > element.open
                    ? GABY_DIAGRAM_COLORS.red
                    : GABY_DIAGRAM_COLORS.muted;

              return (
                <g key={index}>
                  <line
                    x1={element.x}
                    y1={element.high}
                    x2={element.x}
                    y2={element.low}
                    stroke={color}
                    strokeWidth="2"
                  />

                  <rect
                    x={element.x - element.width / 2}
                    y={Math.min(element.open, element.close)}
                    width={element.width}
                    height={Math.max(
                      1,
                      Math.abs(element.close - element.open)
                    )}
                    fill={color}
                  />
                </g>
              );
            }

            default:
              return null;
          }
        })}
      </svg>
    </div>
  );
}