"use client";

import { getSimulatorChartPalette, watchSimulatorChartTheme } from "../simulatorTheme";

import {
  useEffect,
  type RefObject,
  type Dispatch,
  type SetStateAction,
} from "react";

import {
  createChart,
  ColorType,
  CrosshairMode,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
} from "lightweight-charts";

type ChartLifecycleOptions = {
  chartRef: RefObject<HTMLDivElement | null>;
  chartInstanceRef: RefObject<any>;
  candleSeriesRef: RefObject<any>;
  volumeSeriesRef: RefObject<any>;
  rsiSeriesRef: RefObject<any>;
  ma7SeriesRef: RefObject<any>;
  ma25SeriesRef: RefObject<any>;
  ma99SeriesRef: RefObject<any>;
  indicatorPanelRef: RefObject<"VOLUME" | "RSI">;
  setSelectedCandleDate: Dispatch<SetStateAction<string>>;
};

export function useChartLifecycle({
  chartRef,
  chartInstanceRef,
  candleSeriesRef,
  volumeSeriesRef,
  rsiSeriesRef,
  ma7SeriesRef,
  ma25SeriesRef,
  ma99SeriesRef,
  indicatorPanelRef,
  setSelectedCandleDate,
}: ChartLifecycleOptions) {
useEffect(() => {
  const container = chartRef.current;

  if (!container) return;
  if (chartInstanceRef.current) return;

  const desktopTheme = window.matchMedia("(min-width: 1280px)");
    const initialPalette = getSimulatorChartPalette(container, desktopTheme);

  const chart = createChart(container, {
    autoSize: true,

    layout: {
      attributionLogo: false,
      background: {
        type: ColorType.Solid,
        color: initialPalette.background,
      },
      textColor: "#d4d4d8",
    },

    grid: {
      vertLines: {
        color: initialPalette.grid,
      },
      horzLines: {
        color: initialPalette.grid,
      },
    },

    crosshair: {
      mode: CrosshairMode.Normal,
    },

handleScroll: {
  mouseWheel: true,
  pressedMouseMove: window.innerWidth >= 1280,
  horzTouchDrag: true,
  vertTouchDrag: false,
},

handleScale: {
  mouseWheel: true,
  pinch: true,
},

    rightPriceScale: {
      borderColor: "#27272a",
      visible: true,
      entireTextOnly: true,
      scaleMargins: {
        top: 0.05,
        bottom: 0.28,
      },
    },

    timeScale: {
      visible: true,
      borderVisible: true,
      borderColor: "#3f3f46",
      timeVisible: false,
      secondsVisible: false,
      fixLeftEdge: true,
      fixRightEdge: false,
      rightOffset: 30,
      barSpacing: 3,
      minBarSpacing: 1,
    },
  });

  const updateChartTheme = () => {
    const palette = getSimulatorChartPalette(container, desktopTheme);

    chart.applyOptions({
      layout: {
        background: {
          type: ColorType.Solid,
          color: palette.background,
        },
      },
      grid: {
        vertLines: {
          color: palette.grid,
        },
        horzLines: {
          color: palette.grid,
        },
      },
    });
  };

  const stopThemeWatch = watchSimulatorChartTheme(container, desktopTheme, updateChartTheme);

  const candleSeries = chart.addSeries(CandlestickSeries, {
    upColor: "#16a34a",
    downColor: "#dc2626",
    borderVisible: false,
    wickUpColor: "#16a34a",
    wickDownColor: "#dc2626",
    priceLineVisible: true,
    lastValueVisible: true,

    priceFormat: {
      type: "price",
      precision: 2,
      minMove: 0.01,
    },
  });

  candleSeries.priceScale().applyOptions({
    scaleMargins: {
      top: 0.05,
      bottom: 0.28,
    },
  });

  const volumeSeries = chart.addSeries(HistogramSeries, {
    priceFormat: {
      type: "volume",
    },
    priceScaleId: "volume",
  });

  chart.priceScale("volume").applyOptions({
    scaleMargins: {
      top: 0.78,
      bottom: 0,
    },
    visible: false,
  });

  const rsiSeries = chart.addSeries(LineSeries, {
    color: "#f97316",
    lineWidth: 2,
    priceScaleId: "rsi",
    priceLineVisible: false,
    lastValueVisible: true,
  });

  chart.priceScale("rsi").applyOptions({
    scaleMargins: {
      top: 0.78,
      bottom: 0,
    },
    visible: false,
  });

  rsiSeries.createPriceLine({
    price: 70,
    color: "#ef4444",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: false,
    title: "",
  });

  rsiSeries.createPriceLine({
    price: 50,
    color: "#64748b",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: false,
    title: "",
  });

  rsiSeries.createPriceLine({
    price: 30,
    color: "#22c55e",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: false,
    title: "",
  });

  const ma7Series = chart.addSeries(LineSeries, {
    color: "#facc15",
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: false,
  });

  const ma25Series = chart.addSeries(LineSeries, {
    color: "#38bdf8",
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: false,
  });

  const ma99Series = chart.addSeries(LineSeries, {
    color: "#a78bfa",
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: false,
  });


  chartInstanceRef.current = chart;
  candleSeriesRef.current = candleSeries;
  volumeSeriesRef.current = volumeSeries;
  rsiSeriesRef.current = rsiSeries;
  ma7SeriesRef.current = ma7Series;
  ma25SeriesRef.current = ma25Series;
  ma99SeriesRef.current = ma99Series;

  chart.subscribeCrosshairMove((param) => {
    if (!param.time) {
      setSelectedCandleDate("Hover a candle");
      return;
    }

    const rsiData = param.seriesData.get(rsiSeries);

    if (
      indicatorPanelRef.current === "RSI" &&
      rsiData &&
      "value" in rsiData
    ) {
      setSelectedCandleDate(
        `RSI: ${Number(rsiData.value).toFixed(2)}`
      );

      return;
    }

    const time = param.time as any;

    if (typeof time === "object") {
      const date = new Date(
        time.year,
        time.month - 1,
        time.day
      );

      setSelectedCandleDate(
        date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      );
    }
  });

  return () => {
    stopThemeWatch();
    chart.remove();

    chartInstanceRef.current = null;
    candleSeriesRef.current = null;
    volumeSeriesRef.current = null;
    rsiSeriesRef.current = null;
    ma7SeriesRef.current = null;
    ma25SeriesRef.current = null;
    ma99SeriesRef.current = null;

  };
}, []);


}
