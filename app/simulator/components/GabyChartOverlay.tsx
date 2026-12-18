"use client";

import { useEffect, useState } from "react";
import type { GabyChartHighlight } from "../types/gabyChartHighlight";

type Props = {
  highlights: GabyChartHighlight[];
  candleSeriesRef: any;
  chartContainerRef: any;
  chartInstanceRef: any;
};

type OverlayItem =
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

  useEffect(() => {
    const series = candleSeriesRef.current;
    const container = chartContainerRef.current;
    const chart = chartInstanceRef.current;

    if (!series || !container) {
      setItems([]);
      return;
    }

    const update = () => {
      const next: OverlayItem[] = [];

      for (const h of highlights) {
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

    update();

    const observer = new ResizeObserver(update);
    observer.observe(container);

    const handleChartChange = () => {
      update();
    };

    const timeScale = chart?.timeScale();
    timeScale?.subscribeVisibleLogicalRangeChange(handleChartChange);

    return () => {
      observer.disconnect();
      timeScale?.unsubscribeVisibleLogicalRangeChange(handleChartChange);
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

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {items.map((item) =>
        item.type === "AREA" ? (
          <div
            key={item.id}
            className="absolute border border-cyan-400/70 bg-cyan-400/10"
            style={{
              left: item.left,
              top: item.top,
              width: item.width,
              height: item.height,
            }}
          >
            {item.label && (
              <span className="absolute bottom-full left-0 mb-1 whitespace-nowrap text-xs font-semibold text-cyan-400">
                {item.label}
              </span>
            )}
          </div>
        ) : item.type === "CANDLE" ? (
          <div
            key={item.id}
            className={`absolute flex items-center justify-center text-2xl font-bold ${
              item.reason === "Resistance rejection"
                ? "text-red-400"
                : "text-yellow-400"
            }`}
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
              className="absolute h-[2px] bg-cyan-400"
              style={lineStyle(item.upper)}
            />
            <div
              className="absolute h-[2px] bg-cyan-400"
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
                  fill={item.direction === "DOWN" ? "#fb7185" : "#34d399"}
                />
              </marker>
            </defs>

            <line
              x1={item.x1}
              y1={item.y1}
              x2={item.x2}
              y2={item.y2}
              stroke={item.direction === "DOWN" ? "#fb7185" : "#34d399"}
              strokeWidth="3"
              strokeDasharray="8 5"
              markerEnd={`url(#arrowhead-${item.id})`}
            />

            {item.label && (
              <text
                x={(item.x1 + item.x2) / 2}
                y={(item.y1 + item.y2) / 2 - 12}
                textAnchor="middle"
                fill={item.direction === "DOWN" ? "#fb7185" : "#34d399"}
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