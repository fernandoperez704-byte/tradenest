"use client";

import { useEffect, useState } from "react";
import type {
  GabyChartHighlight,
  GabyChartDrawing,
  GabyChartPoint,
  GabyDrawingColor,
} from "../types/gabyChartHighlight";

type Props = {
  highlights: GabyChartHighlight[];
  candleSeriesRef: any;
  chartContainerRef: any;
  chartInstanceRef: any;
};

const DRAWING_COLORS: Record<GabyDrawingColor, string> = {
  cyan: "#22d3ee",
  green: "#34d399",
  red: "#f87171",
  amber: "#fbbf24",
  white: "#f4f4f5",
  muted: "#94a3b8",
  violet: "#a78bfa",
  blue: "#60a5fa",
};

function projectDrawing(
  drawing: GabyChartDrawing,
  chart: any,
  series: any
) {
  const timeScale = chart.timeScale();

  const projectPoint = (point: GabyChartPoint) => {
    let x = timeScale.timeToCoordinate(
      Math.floor(point.time / 1000)
    );

    const y = series.priceToCoordinate(point.price);

    if (x == null || y == null) return null;

    if (point.futureBars) {
      const logical = timeScale.coordinateToLogical(x);

      if (logical == null) return null;

      x = timeScale.logicalToCoordinate(
        logical + point.futureBars
      );
    }

    if (
      x == null ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    ) {
      return null;
    }

    return { x: Number(x), y: Number(y) };
  };

  switch (drawing.kind) {
    case "PATH": {
      const points = drawing.points.map(projectPoint);

      if (
        points.length < 2 ||
        points.some((point) => point === null)
      ) {
        return null;
      }

      return {
        ...drawing,
        points: points as { x: number; y: number }[],
      };
    }

    case "ZONE": {
      const start = projectPoint(drawing.start);
      const end = projectPoint(drawing.end);

      if (!start || !end) return null;

      return {
        ...drawing,
        start,
        end,
      };
    }

    case "PRICE_ZONE": {
      const highY = series.priceToCoordinate(
        drawing.high
      );

      const lowY = series.priceToCoordinate(
        drawing.low
      );

      if (
        highY == null ||
        lowY == null ||
        !Number.isFinite(highY) ||
        !Number.isFinite(lowY)
      ) {
        return null;
      }

      return {
        ...drawing,
        top: Math.min(highY, lowY),
        height: Math.max(
          4,
          Math.abs(lowY - highY)
        ),
      };
    }

    case "LEVEL": {
      const y = series.priceToCoordinate(drawing.price);

      if (y == null || !Number.isFinite(y)) return null;

      return {
        ...drawing,
        y: Number(y),
      };
    }

    case "CANDLE_HIGHLIGHT": {
      const point = projectPoint(drawing.point);
      const highY = series.priceToCoordinate(drawing.high);
      const lowY = series.priceToCoordinate(drawing.low);

      if (
        !point ||
        highY == null ||
        lowY == null ||
        !Number.isFinite(highY) ||
        !Number.isFinite(lowY)
      ) return null;

      const logical = timeScale.coordinateToLogical(point.x);

      const nextX =
        logical == null
          ? null
          : timeScale.logicalToCoordinate(logical + 1);

      const spacing =
        nextX != null &&
        Number.isFinite(nextX) &&
        Math.abs(nextX - point.x) > 0
          ? Math.abs(nextX - point.x)
          : 8;

      const width = Math.max(2, spacing * 0.9);

      return {
        ...drawing,
        point,
        left: point.x - width / 2,
        top: Math.min(highY, lowY) - 2,
        width,
        height: Math.max(
          4,
          Math.abs(lowY - highY) + 4
        ),
      };
    }

    case "LABEL":
    case "MARKER": {
      const point = projectPoint(drawing.point);

      if (!point) return null;

      return {
        ...drawing,
        point,
      };
    }
  }
}

type OverlayItem =
  | {
      id: string;
      type: "DYNAMIC";
      width: number;
      height: number;
      drawing: NonNullable<ReturnType<typeof projectDrawing>>;
    }
  | {
      id: string;
      type: "AREA";
      left: number;
      top: number;
      width: number;
      height: number;
      label?: string;
    }
  | {
      id: string;
      type: "SUPPORT" | "RESISTANCE";
      top: number;
      height: number;
    }
  | {
      id: string;
      type: "TRENDLINE";
      upper: { x1: number; y1: number; x2: number; y2: number };
      lower: { x1: number; y1: number; x2: number; y2: number };
    }
  | {
      id: string;
      type: "CANDLE";
      left: number;
      top: number;
      width: number;
      height: number;
      reason?: string;
    }
  | {
      id: string;
      type: "SCENARIO_ARROW";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      direction: "UP" | "DOWN";
      label?: string;
    };

export default function GabyChartOverlay({
  highlights,
  candleSeriesRef,
  chartContainerRef,
  chartInstanceRef,
}: Props) {
  const [items, setItems] = useState<OverlayItem[]>([]);
const [showDynamicLegend, setShowDynamicLegend] =
  useState(false);

  useEffect(() => {
    const series = candleSeriesRef.current;
    const container = chartContainerRef.current;
    const chart = chartInstanceRef.current;

    if (!series || !container || highlights.length === 0) {
      setItems([]);
      return;
    }

    let disposed = false;
    let frame: number | null = null;

    const update = () => {
      if (
        disposed ||
        candleSeriesRef.current !== series ||
        chartInstanceRef.current !== chart
      ) {
        return;
      }

      const next: OverlayItem[] = [];

      for (const h of highlights) {
        if (h.type === "DYNAMIC" && chart) {
          const drawing = projectDrawing(
            h.drawing,
            chart,
            series
          );

          if (drawing) {
            next.push({
              id: h.id,
              type: "DYNAMIC",
              width: chart.timeScale().width(),
              height: container.clientHeight,
              drawing,
            });
          }

          continue;
        }

        if (h.type === "AREA" && chart) {
          const timeScale = chart.timeScale();

          const hasTimeRange =
            h.startTime != null && h.endTime != null;

          const x1 = hasTimeRange
            ? timeScale.timeToCoordinate(
                Math.floor(h.startTime! / 1000) as any
              )
            : 0;

          const x2 = hasTimeRange
            ? timeScale.timeToCoordinate(
                Math.floor(h.endTime! / 1000) as any
              )
            : timeScale.width();

          const highY = series.priceToCoordinate(h.high);
          const lowY = series.priceToCoordinate(h.low);

          if (
            x1 == null ||
            x2 == null ||
            highY == null ||
            lowY == null
          ) {
            continue;
          }

          next.push({
            id: h.id,
            type: "AREA",
            left: Math.min(x1, x2),
            top: Math.min(highY, lowY),
            width: Math.max(4, Math.abs(x2 - x1)),
            height: Math.max(4, Math.abs(lowY - highY)),
            label: h.label,
          });

          continue;
        }

        if (h.type === "SCENARIO_ARROW" && chart) {
          const timeScale = chart.timeScale();

          const x1 = timeScale.timeToCoordinate(
            Math.floor(h.startTime / 1000) as any
          );

          const startLogical = timeScale.coordinateToLogical(x1 ?? 0);

          const candleSpacingMs = Math.max(
            1,
            (h.endTime - h.startTime) / 5
          );

          const futureBars =
            (h.endTime - h.startTime) / candleSpacingMs;

          const x2 =
            startLogical == null
              ? null
              : timeScale.logicalToCoordinate(
                  startLogical + futureBars
                );

          const y1 = series.priceToCoordinate(h.startPrice);
          const y2 = series.priceToCoordinate(h.targetPrice);

          if (
            x1 == null ||
            x2 == null ||
            y1 == null ||
            y2 == null
          ) {
            continue;
          }

          next.push({
            id: h.id,
            type: "SCENARIO_ARROW",
            x1,
            y1,
            x2,
            y2,
            direction: h.direction,
            label: h.label,
          });

          continue;
        }

        if (h.type === "CANDLE" && chart) {
          const x = chart.timeScale().timeToCoordinate(
            Math.floor(Number(h.time) / 1000) as any
          );

          const highY = series.priceToCoordinate(h.high);
          const lowY = series.priceToCoordinate(h.low);

          if (x == null || highY == null || lowY == null) continue;

          next.push({
            id: h.id,
            type: "CANDLE",
            left: x - 6,
            top: Math.min(highY, lowY) - 4,
            width: 12,
            height: Math.abs(lowY - highY) + 8,
            reason: h.reason,
          });

          continue;
        }

        if (h.type === "SUPPORT" || h.type === "RESISTANCE") {
          const highY = series.priceToCoordinate(h.high);
          const lowY = series.priceToCoordinate(h.low);

          if (highY == null || lowY == null) continue;

          next.push({
            id: h.id,
            type: h.type,
            top: Math.min(highY, lowY),
            height: Math.max(4, Math.abs(lowY - highY)),
          });

          continue;
        }

        if (h.type === "TRENDLINE" && chart) {
          const convert = (line: typeof h.upper) => {
            const x1 = chart.timeScale().timeToCoordinate(
              Math.floor(Number(line.startTime) / 1000) as any
            );

            const x2 = chart.timeScale().timeToCoordinate(
              Math.floor(Number(line.endTime) / 1000) as any
            );

            const y1 = series.priceToCoordinate(line.startPrice);
            const y2 = series.priceToCoordinate(line.endPrice);

            if (
              x1 == null ||
              x2 == null ||
              y1 == null ||
              y2 == null
            ) {
              return null;
            }

            return { x1, y1, x2, y2 };
          };

          const upper = convert(h.upper);
          const lower = convert(h.lower);

          if (upper && lower) {
            next.push({
              id: h.id,
              type: "TRENDLINE",
              upper,
              lower,
            });
          }
        }
      }

      setItems((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(next)) {
          return prev;
        }

        return next;
      });
    };

    const scheduleUpdate = () => {
      if (disposed || frame !== null) return;

      frame = requestAnimationFrame(() => {
        frame = null;

        if (!disposed) {
          update();
        }
      });
    };

    // Observe the chart's own rendering lifecycle.
    // Actual drawings continue to use the existing overlay.
    const renderObserver = {
      updateAllViews: scheduleUpdate,
    };

    series.attachPrimitive(renderObserver);
    series.subscribeDataChanged(scheduleUpdate);

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(container);

    const timeScale = chart?.timeScale();
    timeScale?.subscribeVisibleLogicalRangeChange(scheduleUpdate);

    scheduleUpdate();

    return () => {
      disposed = true;

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }

      observer.disconnect();

      try {
        timeScale?.unsubscribeVisibleLogicalRangeChange(scheduleUpdate);
        series.unsubscribeDataChanged(scheduleUpdate);
        series.detachPrimitive(renderObserver);
      } catch {
        // The chart or series may already have been destroyed.
      }
    };
  }, [
    highlights,
    candleSeriesRef,
    chartContainerRef,
    chartInstanceRef,
  ]);

  const lineStyle = (
    line: { x1: number; y1: number; x2: number; y2: number }
  ) => {
    const width = Math.hypot(
      line.x2 - line.x1,
      line.y2 - line.y1
    );

    const angle =
      Math.atan2(
        line.y2 - line.y1,
        line.x2 - line.x1
      ) *
      (180 / Math.PI);

    return {
      left: line.x1,
      top: line.y1,
      width,
      transform: `rotate(${angle}deg)`,
      transformOrigin: "0 50%",
    };
  };

  const hasDynamicPaths = items.some(
    (item) =>
      item.type === "DYNAMIC" &&
      item.drawing.kind === "PATH"
  );

  const annotations: {
    id: string;
    number: number;
    text: string;
    color: string;
    width: number;
    anchor: { x: number; y: number };
    marker: { x: number; y: number } | null;
  }[] = [];

  for (const item of items) {
    if (item.type !== "DYNAMIC") continue;

    const drawing = item.drawing;

    const text =
      drawing.kind === "LABEL"
        ? drawing.text
        : drawing.label;

    if (!text?.trim()) continue;

    const anchor =
      drawing.kind === "PATH"
        ? drawing.points[drawing.points.length - 1]
        : drawing.kind === "ZONE"
        ? {
            x: Math.min(drawing.start.x, drawing.end.x),
            y: Math.min(drawing.start.y, drawing.end.y),
          }
        : drawing.kind === "PRICE_ZONE"
        ? {
            x: Math.max(
              14,
              item.width -
                Math.min(
                  300,
                  Math.floor(item.width * 0.42)
                ) -
                40
            ),
            y: drawing.top + drawing.height / 2,
          }
        : drawing.kind === "LEVEL"
        ? {
            x: Math.max(
              14,
              item.width -
                Math.min(
                  300,
                  Math.floor(item.width * 0.42)
                ) -
                40
            ),
            y: drawing.y,
          }
        : drawing.point;

    let marker: { x: number; y: number } | null = null;

    const visible =
      (
        showDynamicLegend ||
        !hasDynamicPaths ||
        drawing.kind === "PATH"
      ) &&
      anchor.x >= 0 &&
      anchor.x <= item.width &&
      anchor.y >= 0 &&
      anchor.y <= item.height &&
      item.width >= 28 &&
      item.height >= 28;

    if (visible) {
      for (
        let ring = 0;
        ring <= 10 && !marker;
        ring++
      ) {
        const distance = ring * 24;

        const offsets =
          ring === 0
            ? [[0, 0]]
            : [
                [0, -distance],
                [distance, 0],
                [-distance, 0],
                [0, distance],
                [-distance, -distance],
                [distance, -distance],
                [-distance, distance],
                [distance, distance],
              ];

        for (const [dx, dy] of offsets) {
          const x = Math.max(
            14,
            Math.min(item.width - 14, anchor.x + dx)
          );

          const y = Math.max(
            14,
            Math.min(
              item.height - 14,
              anchor.y - 18 + dy
            )
          );

          const available = annotations.every(
            (annotation) =>
              !annotation.marker ||
              Math.hypot(
                annotation.marker.x - x,
                annotation.marker.y - y
              ) >= 24
          );

          if (available) {
            marker = { x, y };
            break;
          }
        }
      }
    }

    annotations.push({
      id: item.id,
      number: annotations.length + 1,
      text: text.replace(
        /^(?:hypothetical[:\s]+)+/i,
        "Hypothetical: "
      ),
      color: DRAWING_COLORS[drawing.color],
      width: item.width,
      anchor,
      marker,
    });
  }

  const plotWidth = annotations[0]?.width ?? 0;

  const legendWidth = Math.max(
    0,
    Math.min(
      showDynamicLegend ? 300 : 172,
      Math.floor(plotWidth * 0.42)
    )
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {annotations.length > 0 && legendWidth > 0 && (
        <div
          className="pointer-events-auto absolute top-2 z-30 hidden rounded-lg border border-white/10 bg-[color:var(--tnx-simulator-raised,#0b1120)]/95 shadow-lg xl:block"
          style={{
            width: legendWidth,
            left: plotWidth - legendWidth - 8,
          }}
        >
          <button
            type="button"
            aria-expanded={showDynamicLegend}
            onClick={() =>
              setShowDynamicLegend((prev) => !prev)
            }
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-cyan-400"
          >
            <span>Gaby annotations</span>

            <span className="text-zinc-400">
              {showDynamicLegend ? "Hide" : "Show"}
            </span>
          </button>

          {showDynamicLegend && (
            <div className="max-h-[160px] space-y-2 overflow-y-auto border-t border-white/10 px-3 py-2 education-scrollbar">
              {annotations.map((annotation) => (
                <div
                  key={annotation.id}
                  className="flex items-start gap-2"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-[#0b1120]"
                    style={{
                      backgroundColor: annotation.color,
                    }}
                  >
                    {annotation.number}
                  </span>

                  <span className="break-words text-[11px] leading-4 text-zinc-200">
                    {annotation.text}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {items.map((item) =>
        item.type === "DYNAMIC" ? (
          <svg
            key={item.id}
            className="absolute left-0 top-0 h-full overflow-hidden"
            style={{ width: item.width }}
          >
            {(() => {
              const drawing = item.drawing;
              const color = DRAWING_COLORS[drawing.color];
              const arrowId = `gaby-dynamic-arrow-${item.id}`;

              const label = (
                _x: number,
                _y: number,
                text?: string
              ) => {
                if (!text) return null;

                const annotation = annotations.find(
                  (entry) => entry.id === item.id
                );

                if (!annotation?.marker) return null;

                const { marker, anchor } = annotation;

                return (
                  <g>
                    <line
                      x1={anchor.x}
                      y1={anchor.y}
                      x2={marker.x}
                      y2={marker.y}
                      stroke={color}
                      strokeWidth="1"
                      strokeOpacity="0.8"
                    />

                    <circle
                      cx={marker.x}
                      cy={marker.y}
                      r="10"
                      fill={color}
                      stroke="#0b1120"
                      strokeWidth="2"
                    />

                    <text
                      x={marker.x}
                      y={marker.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#0b1120"
                      fontSize="11"
                      fontWeight="bold"
                    >
                      {annotation.number}
                    </text>
                  </g>
                );
              };

              switch (drawing.kind) {
                case "PATH": {
                  const last =
                    drawing.points[drawing.points.length - 1];

                  return (
                    <>
                      <defs>
                        <marker
                          id={arrowId}
                          markerWidth="10"
                          markerHeight="10"
                          refX="8"
                          refY="4"
                          orient="auto"
                          markerUnits="userSpaceOnUse"
                        >
                          <path
                            d="M0,0 L0,8 L8,4 Z"
                            fill={color}
                          />
                        </marker>
                      </defs>

                      <polyline
                        points={drawing.points
                          .map((p) => `${p.x},${p.y}`)
                          .join(" ")}
                        fill="none"
                        stroke={color}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        strokeDasharray={
                          drawing.dashed ? "8 5" : undefined
                        }
                        markerEnd={
                          drawing.arrow
                            ? `url(#${arrowId})`
                            : undefined
                        }
                      />

                      {drawing.points
                        .slice(1, -1)
                        .map((point, index) => {
                          const previous =
                            drawing.points[index];

                          const following =
                            drawing.points[index + 2];

                          const incoming =
                            point.y - previous.y;

                          const outgoing =
                            following.y - point.y;

                          const isTurningPoint =
                            incoming * outgoing < 0;

                          if (!isTurningPoint) {
                            return null;
                          }

                          return (
                            <circle
                              key={`turn-${index}`}
                              cx={point.x}
                              cy={point.y}
                              r="4"
                              fill="#0b1120"
                              stroke={color}
                              strokeWidth="2"
                            />
                          );
                        })}

                      {label(
                        last.x,
                        last.y - 12,
                        drawing.label
                      )}
                    </>
                  );
                }

                case "ZONE": {
                  const x = Math.min(
                    drawing.start.x,
                    drawing.end.x
                  );

                  const y = Math.min(
                    drawing.start.y,
                    drawing.end.y
                  );

                  return (
                    <>
                      <rect
                        x={x}
                        y={y}
                        width={Math.max(
                          6,
                          Math.abs(
                            drawing.end.x - drawing.start.x
                          )
                        )}
                        height={Math.max(
                          4,
                          Math.abs(
                            drawing.end.y - drawing.start.y
                          )
                        )}
                        fill={color}
                        fillOpacity="0.12"
                        stroke={color}
                        strokeWidth="1.5"
                      />

                      {label(x, y - 8, drawing.label)}
                    </>
                  );
                }

                case "PRICE_ZONE":
                  return (
                    <>
                      <rect
                        x={0}
                        y={drawing.top}
                        width={item.width}
                        height={drawing.height}
                        fill={color}
                        fillOpacity="0.12"
                        stroke={color}
                        strokeWidth="1.2"
                      />

                      {label(
                        item.width - 40,
                        drawing.top - 8,
                        drawing.label
                      )}
                    </>
                  );

                case "LEVEL":
                  return (
                    <>
                      <line
                        x1={0}
                        y1={drawing.y}
                        x2={item.width}
                        y2={drawing.y}
                        stroke={color}
                        strokeWidth="1.5"
                        strokeDasharray={
                          drawing.dashed ? "8 5" : undefined
                        }
                      />

                      {label(
                        12,
                        drawing.y - 8,
                        drawing.label
                      )}
                    </>
                  );

                case "LABEL":
                  return label(
                    drawing.point.x,
                    drawing.point.y - 8,
                    drawing.text
                  );

                case "CANDLE_HIGHLIGHT":
                  return (
                    <>
                      <rect
                        x={drawing.left}
                        y={drawing.top}
                        width={drawing.width}
                        height={drawing.height}
                        rx="2"
                        fill="none"
                        stroke={color}
                        strokeWidth="1.5"
                      />

                      {label(
                        drawing.point.x,
                        drawing.top - 8,
                        drawing.label
                      )}
                    </>
                  );

                case "MARKER":
                  return (
                    <>
                      <circle
                        cx={drawing.point.x}
                        cy={drawing.point.y}
                        r="5"
                        fill={color}
                        stroke="#0b1120"
                        strokeWidth="2"
                      />

                      {label(
                        drawing.point.x + 8,
                        drawing.point.y - 10,
                        drawing.label
                      )}
                    </>
                  );
              }
            })()}
          </svg>
        ) : item.type === "AREA" ? (
          <div
            key={item.id}
            className="absolute border border-zinc-100/70 bg-white/10"
            style={{
              left: item.left,
              top: item.top,
              width: item.width,
              height: item.height,
            }}
          >
            {item.label && (
              <span className="absolute bottom-full left-0 mb-1 whitespace-nowrap text-xs font-semibold text-zinc-100">
                {item.label}
              </span>
            )}
          </div>
        ) : item.type === "CANDLE" ? (
          <div
            key={item.id}
            className="absolute flex items-center justify-center text-2xl font-bold text-zinc-100"
            style={{
              left: item.left + item.width / 2 - 12,
              top:
                item.reason === "Resistance rejection"
                  ? item.top - 28
                  : item.top + item.height + 4,
              width: 24,
              height: 28,
            }}
          >
            {item.reason === "Resistance rejection" ? "↓" : "↑"}
          </div>
        ) : item.type === "TRENDLINE" ? (
          <div key={item.id}>
            <div
              className="absolute h-[2px] bg-zinc-100"
              style={lineStyle(item.upper)}
            />
            <div
              className="absolute h-[2px] bg-zinc-100"
              style={lineStyle(item.lower)}
            />
          </div>
        ) : item.type === "SCENARIO_ARROW" ? (
          <svg
            key={item.id}
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <marker
                id={`arrowhead-${item.id}`}
                markerWidth="14"
                markerHeight="14"
                refX="12"
                refY="5"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path
                  d="M0,0 L0,10 L12,5 z"
                  fill={DRAWING_COLORS.white}
                />
              </marker>
            </defs>

            <line
              x1={item.x1}
              y1={item.y1}
              x2={item.x2}
              y2={item.y2}
              stroke={DRAWING_COLORS.white}
              strokeWidth="3"
              strokeDasharray="8 5"
              markerEnd={`url(#arrowhead-${item.id})`}
            />

            {item.label && (
              <text
                x={(item.x1 + item.x2) / 2}
                y={(item.y1 + item.y2) / 2 - 12}
                textAnchor="middle"
                fill={DRAWING_COLORS.white}
                fontSize="12"
                fontWeight="bold"
              >
                {item.label}
              </text>
            )}
          </svg>
        ) : (
          <div
            key={item.id}
            className={`absolute left-0 right-[70px] border-y ${
              item.type === "SUPPORT"
                ? "border-emerald-400/60 bg-emerald-400/10"
                : "border-red-400/60 bg-red-400/10"
            }`}
            style={{
              top: item.top,
              height: item.height,
            }}
          />
        )
      )}
    </div>
  );
}