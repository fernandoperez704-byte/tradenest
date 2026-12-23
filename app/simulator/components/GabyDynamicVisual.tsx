"use client";

import { useId } from "react";

import {
  GABY_DIAGRAM_COLORS,
  validateGabyDiagram,
  type GabyDiagram,
  type GabyPriceChart,
} from "@/lib/gaby/core/gabyDiagram";

type Props = {
  diagram: GabyDiagram;
  title: string;
};

function DynamicPriceCharts({
  charts,
}: {
  charts: GabyPriceChart[];
}) {
  const allPrices = charts.flatMap((chart) => [
    ...chart.prices,
    ...chart.levels.map((level) => level.price),
  ]);

  const min = Math.min(...allPrices);
  const max = Math.max(...allPrices);

  const padding =
    max > min
      ? (max - min) * 0.12
      : Math.max(max * 0.05, 1);

  const minimum = Math.max(0, min - padding);
  const maximum = max + padding;

  const left = 58;
  const right = 460;
  const top = 20;
  const bottom = 245;

  const formatPrice = (price: number) =>
    price.toLocaleString("en-US", {
      maximumSignificantDigits: 6,
      notation: price >= 1000000 ? "compact" : "standard",
    });

  const y = (price: number) =>
    bottom -
    ((price - minimum) / (maximum - minimum)) *
      (bottom - top);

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
      {charts.map((chart, chartIndex) => {
        const x = (index: number) =>
          left +
          (index / (chart.prices.length - 1)) *
            (right - left);

        return (
          <div
            key={chartIndex}
            className="min-w-0 rounded-xl border border-white/10 bg-[#0b1120] p-3"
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
              {Array.from({ length: 5 }, (_, index) => {
                const price =
                  minimum +
                  ((maximum - minimum) * index) / 4;

                return (
                  <g key={index}>
                    <line
                      x1={left}
                      x2={right}
                      y1={y(price)}
                      y2={y(price)}
                      stroke="#263345"
                      strokeWidth="1"
                    />

                    <text
                      x={left - 8}
                      y={y(price) + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="#94a3b8"
                    >
                      {formatPrice(price)}
                    </text>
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

              <text
                x={(left + right) / 2}
                y="275"
                textAnchor="middle"
                fontSize="13"
                fill="#94a3b8"
              >
                Time →
              </text>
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
}: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const validatedDiagram = validateGabyDiagram(diagram);

  if (!validatedDiagram) return null;

  if (validatedDiagram.priceCharts?.length) {
    return (
      <DynamicPriceCharts
        charts={validatedDiagram.priceCharts}
      />
    );
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-cyan-400/10 bg-[#0b1120]">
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