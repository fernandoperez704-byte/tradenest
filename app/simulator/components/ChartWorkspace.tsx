
import { getGlobalFuturesProductId } from "@/lib/market/globalFuturesAssets";
import { useEffect, useMemo, useRef, useState } from "react";
import { Moon } from "lucide-react";
import { EngineSelector, EngineType } from "./EngineSelector";
import MobileAssetSearch from "./MobileAssetSearch";
import { buildTrendAnalysis } from "../../../lib/traderDevelopment/trendAnalysis";
import { buildRiskAnalysis } from "../../../lib/traderDevelopment/riskAnalysis";
import { buildEntryQualityAnalysis } from "../../../lib/traderDevelopment/entryQualityAnalysis";
import { buildExitManagementAnalysis } from "../../../lib/traderDevelopment/exitManagementAnalysis";
import type { GabyChartHighlight } from "../types/gabyChartHighlight";
import GabyChartOverlay from "./GabyChartOverlay";
import FibonacciLabelsOverlay from "./drawingTools/FibonacciLabelsOverlay";
import HorizontalLineLabelsOverlay from "./drawingTools/HorizontalLineLabelsOverlay";
import PriceRangeMeasurementOverlay from "./drawingTools/PriceRangeMeasurementOverlay";
import type { PriceRangeMeasurement } from "./drawingTools/PriceRangeMeasurementTool";


type ChartWorkspaceProps = {
  simulatorTheme: "classic" | "black";
  onToggleSimulatorTheme: () => void;
  reviews: any[];
  mobileView: "WATCHLIST" | "TRADE" | "ORDER";
  setMobileView: (view: "WATCHLIST" | "TRADE" | "ORDER") => void;

  searchTerm: string;
  setSearchTerm: (value: string) => void;

watchlist: {
  symbol: string;
  name: string;
  price: number | undefined;
}[];

watchlistPriceChanges: Partial<Record<string, number | null>>;

setSelectedCoin: (coin: any) => void;

  selectedCoin: string;
  currentPrice?: number;
  priceChange24h?: number | null;
  priceHigh24h?: number | null;
  priceLow24h?: number | null;
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  selectedTimeframe: string;
  setSelectedTimeframe: (timeframe: string) => void;
  now: Date | null;
stockMarketOpen: boolean;
stockNextOpen: string | null;
indicatorPanel: "VOLUME" | "RSI";
setIndicatorPanel: (panel: "VOLUME" | "RSI") => void;


  chartInstanceRef: any;
  candleSeriesRef: any;
  chartRef: any;
  manualHorizontalLines: Array<{
    id: string;
    price: number;
    label: string;
    labelX: number | null;
  }>;
  horizontalLineDeletePosition: { x: number; y: number } | null;
  onDeleteHorizontalLine: () => void;
  onSaveHorizontalLineLabel: (id: string, label: string) => void;
  onStartHorizontalLineLabelEdit: () => void;
  onSetHorizontalLineLabelPosition: (id: string, x: number) => void;
  trendLineDeletePosition: { x: number; y: number } | null;
  onDeleteTrendLine: () => void;
  fibonacciDeletePosition: { x: number; y: number } | null;
  onDeleteFibonacci: () => void;
  fibonacciDrawingsRef: React.RefObject<any[]>;
  pendingFibonacciPointRef: React.RefObject<any>;
  priceRangeDrawings: PriceRangeMeasurement[];
  priceRangePreview: PriceRangeMeasurement | null;
  priceRangeDeletePosition: { x: number; y: number } | null;
  onDeletePriceRange: () => void;
  onDeletePriceRangeById: (id: string) => void;
  history: { time: string | number }[];
  selectedDrawingTools: string[];
  activeEngines: EngineType[];
  setActiveEngines: React.Dispatch<React.SetStateAction<EngineType[]>>;
  onDrawingToolsChange: (tools: string[]) => void;
onAskGaby: () => void;
gabyChartHighlights: GabyChartHighlight[];
tourStep: number | null;
};

export default function ChartWorkspace({
  simulatorTheme,
  onToggleSimulatorTheme,
  reviews,
  mobileView,
  setMobileView,
searchTerm,
setSearchTerm,
watchlist,
watchlistPriceChanges,
setSelectedCoin,
selectedCoin,
  currentPrice,
  priceChange24h,
  priceHigh24h,
  priceLow24h,
  marketMode,
selectedTimeframe,
setSelectedTimeframe,
now,
stockMarketOpen,
stockNextOpen,
indicatorPanel,
setIndicatorPanel,
chartInstanceRef,
candleSeriesRef,
chartRef,
manualHorizontalLines,
horizontalLineDeletePosition,
onDeleteHorizontalLine,
onSaveHorizontalLineLabel,
onStartHorizontalLineLabelEdit,
onSetHorizontalLineLabelPosition,
trendLineDeletePosition,
onDeleteTrendLine,
fibonacciDeletePosition,
onDeleteFibonacci,
fibonacciDrawingsRef,
pendingFibonacciPointRef,
priceRangeDrawings,
priceRangePreview,
priceRangeDeletePosition,
onDeletePriceRange,
onDeletePriceRangeById,
history,
selectedDrawingTools,
activeEngines,
setActiveEngines,
onDrawingToolsChange,
onAskGaby,
gabyChartHighlights,
tourStep,
}: ChartWorkspaceProps) {


const [toolsOpen, setToolsOpen] = useState(false);
const [timeframesOpen, setTimeframesOpen] = useState(false);
const timeframesDropdownRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  if (!timeframesOpen) return;

  const handleClickOutside = (event: PointerEvent) => {
    if (
      timeframesDropdownRef.current &&
      !timeframesDropdownRef.current.contains(event.target as Node)
    ) {
      setTimeframesOpen(false);
    }
  };

  document.addEventListener("pointerdown", handleClickOutside);

  return () => {
    document.removeEventListener("pointerdown", handleClickOutside);
  };
}, [timeframesOpen]);
const [favoriteTimeframes, setFavoriteTimeframes] = useState<string[]>([
  "1H",
  "2H",
  "4H",
  "6H",
  "1D",
  "1W",
  "1MO",
]);

useEffect(() => {
  try {
    const saved = window.localStorage.getItem("tradenestx-timeframe-favorites");

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        const validTimeframes = [
          "1M", "5M", "15M", "30M",
          "1H", "2H", "4H", "6H",
          "1D", "1W", "1MO",
        ];

        setFavoriteTimeframes(
          parsed.filter(
            (timeframe): timeframe is string =>
              typeof timeframe === "string" &&
              validTimeframes.includes(timeframe)
          )
        );
      }
    }
  } catch {
    // Keep the default favorites if saved preferences are invalid.
  }
}, []);

useEffect(() => {
  window.localStorage.setItem(
    "tradenestx-timeframe-favorites",
    JSON.stringify(favoriteTimeframes)
  );
}, [favoriteTimeframes]);

const [engineCloseSignal, setEngineCloseSignal] = useState(0);

const toolsDropdownRef = useRef<HTMLDivElement>(null);

const [stockOpenCountdown, setStockOpenCountdown] = useState("");

useEffect(() => {
  if (!toolsOpen) return;

  const handleClickOutside = (event: PointerEvent) => {
    if (
      toolsDropdownRef.current &&
      !toolsDropdownRef.current.contains(event.target as Node)
    ) {
      setToolsOpen(false);
    }
  };

  document.addEventListener("pointerdown", handleClickOutside);

  return () => {
    document.removeEventListener("pointerdown", handleClickOutside);
  };
}, [toolsOpen]);

useEffect(() => {
  if (
    marketMode !== "STOCKS" ||
    stockMarketOpen ||
    !stockNextOpen
  ) {
    setStockOpenCountdown("");
    return;
  }

  const updateCountdown = () => {
    const nextOpenTime = new Date(stockNextOpen).getTime();
    const difference = nextOpenTime - Date.now();

    if (difference <= 0) {
      setStockOpenCountdown("");
      return;
    }

    const totalSeconds = Math.floor(difference / 1000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (days > 0) {
      setStockOpenCountdown(`${days}d ${hours}h ${minutes}m`);
    } else if (hours > 0) {
      setStockOpenCountdown(`${hours}h ${minutes}m ${seconds}s`);
    } else {
      setStockOpenCountdown(`${minutes}m ${seconds}s`);
    }
  };

  updateCountdown();

  const interval = window.setInterval(updateCountdown, 1000);

  return () => window.clearInterval(interval);
}, [marketMode, stockMarketOpen, stockNextOpen]);

const normalizedReviews = useMemo(() => {
  return (reviews || []).map((item) => {
    const savedReview =
      item?.review ??
      item?.automaticReview ??
      item;

    return {
      ...savedReview,

      mode:
        item?.mode ??
        savedReview?.mode ??
        item?.tradeContext?.account?.marketMode ??
        null,

      coin:
        item?.coin ??
        savedReview?.coin ??
        item?.tradeContext?.market?.coin ??
        savedReview?.tradeContext?.market?.coin ??
        null,

      leverage:
        item?.leverage ??
        savedReview?.leverage ??
        savedReview?.engine?.risk?.leverage ??
        1,

      margin:
        item?.margin ??
        savedReview?.margin ??
        savedReview?.engine?.risk?.margin ??
        0,

      positionSize:
        item?.positionSize ??
        savedReview?.positionSize ??
        savedReview?.engine?.risk?.positionSize ??
        0,

      balanceAtEntry:
        item?.balanceAtEntry ??
        savedReview?.balanceAtEntry ??
        item?.tradeContext?.account?.balanceAtEntry ??
        savedReview?.tradeContext?.account?.balanceAtEntry ??
        0,

      amount:
        item?.amount ??
        savedReview?.amount ??
        item?.tradeResult?.amount ??
        0,

      tradeContext:
        item?.tradeContext ??
        savedReview?.tradeContext ??
        null,

      managementReview:
        savedReview?.managementReview ??
        savedReview?.management ??
        savedReview?.engine?.management ??
        item?.management ??
        null,
    };
  });
}, [reviews]);

const engineResults = useMemo(() => {
  return {
    trendBias: buildTrendAnalysis(normalizedReviews),
    riskZone: buildRiskAnalysis(normalizedReviews),
    entryQuality: buildEntryQualityAnalysis(normalizedReviews),
    tradeManagement:
      buildExitManagementAnalysis(normalizedReviews),
  };
}, [normalizedReviews]);

const engineData: Partial<Record<EngineType, string>> = {
  trendBias:
    engineResults.trendBias.aligned +
      engineResults.trendBias.against ===
    0
      ? "No Data"
      : `${engineResults.trendBias.status} · ${engineResults.trendBias.alignmentRate}% aligned`,

riskZone:
  engineResults.riskZone.lowRisk +
    engineResults.riskZone.mediumRisk +
    engineResults.riskZone.highRisk ===
  0
    ? "No Data"
    : `${engineResults.riskZone.status} · ${engineResults.riskZone.highRiskRate}% high risk`,

  entryQuality:
    engineResults.entryQuality.good +
      engineResults.entryQuality.average +
      engineResults.entryQuality.poor ===
    0
      ? "No Data"
      : `${engineResults.entryQuality.status} · ${engineResults.entryQuality.goodEntryRate}% good`,

  tradeManagement:
    engineResults.tradeManagement.total === 0
      ? "No Data"
      : `${engineResults.tradeManagement.status} · ${engineResults.tradeManagement.averageExitEfficiency}% efficiency`,
};

  const handleEngineToggle = (engine: EngineType) => {
    setActiveEngines((prev) => {
      if (prev.includes(engine)) return prev.filter((e) => e !== engine);
      if (prev.length >= 3) return prev;
      return [...prev, engine];
    });
  };

const formattedPrice =
  currentPrice == null
    ? "Loading..."
    : currentPrice >= 1000
    ? `$${currentPrice.toLocaleString(undefined, {
        maximumFractionDigits: 2,
      })}`
    : currentPrice >= 1
    ? `$${currentPrice.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 3,
      })}`
    : currentPrice >= 0.01
    ? `$${currentPrice.toLocaleString(undefined, {
        minimumFractionDigits: 3,
        maximumFractionDigits: 5,
      })}`
: `$${currentPrice.toLocaleString(undefined, {
    minimumFractionDigits: 8,
    maximumFractionDigits: 8,
  })}`;


function getEnginePercentColor(
  engineId: EngineType,
  value: number
) {
  if (engineId === "riskZone") {
    if (value >= 60) return "text-red-400";
    if (value >= 30) return "text-yellow-400";
    return "text-green-400";
  }

  if (value >= 70) return "text-green-400";
  if (value >= 40) return "text-yellow-400";
  return "text-red-400";
}

return (
  <div
    className={`min-w-0 w-full bg-black rounded-none border-0 pt-3 xl:rounded-2xl xl:border xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-panel,#111827)] xl:p-4 h-auto xl:h-[clamp(460px,calc(100dvh_-_132px),690px)] flex flex-col overflow-visible ${
      mobileView === "TRADE" ? "flex" : "hidden xl:flex"
    } ${
      tourStep === 2
        ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
        : ""
    }`}
  >

{mobileView === "TRADE" && (
  <MobileAssetSearch
    marketMode={marketMode}
    searchTerm={searchTerm}
    setSearchTerm={setSearchTerm}
    watchlist={watchlist}
    priceChanges={watchlistPriceChanges}
    onBack={() => setMobileView("WATCHLIST")}
    onSelect={symbol => setSelectedCoin(symbol)}
  />
)}

<div className="mb-2 border-b border-zinc-800 pb-2 xl:hidden">
  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] grid-rows-[auto_auto_auto] items-center gap-x-2 gap-y-0.5">
    <div className="flex items-center gap-2 whitespace-nowrap">
      <h2 className="text-base font-black text-white">
        {marketMode === "STOCKS"
  ? selectedCoin
  : marketMode === "GLOBAL_FUTURES"
  ? `${getGlobalFuturesProductId(selectedCoin)?.split("_")[0] ?? selectedCoin}/USDC`
  : `${selectedCoin}/USD`}
      </h2>

      {priceChange24h != null && (
        <span
          className={`text-xs font-bold ${
            priceChange24h >= 0 ? "text-green-400" : "text-red-400"
          }`}
        >
          {priceChange24h > 0 ? "+" : ""}
          {priceChange24h.toFixed(2)}%
        </span>
      )}
    </div>

    <p className="whitespace-nowrap text-left text-xs text-zinc-400 justify-self-end w-[120px]">
      {(marketMode !== "STOCKS" || priceHigh24h != null) && (
        <>
          {marketMode === "STOCKS" ? "Day High:" : "24H High:"}{" "}
          <span className="text-green-400">
            {priceHigh24h != null
              ? `$${priceHigh24h.toLocaleString(undefined, {
                  maximumFractionDigits: priceHigh24h < 1 ? 8 : 2,
                })}`
              : "--"}
          </span>
        </>
      )}
    </p>

    <p className="row-span-2 self-center whitespace-nowrap text-[clamp(1.4rem,6.5vw,2.25rem)] font-black tracking-tight text-white">
      {formattedPrice}
    </p>

    <p className="whitespace-nowrap text-left text-xs text-zinc-400 justify-self-end w-[120px]">
      {(marketMode !== "STOCKS" || priceLow24h != null) && (
        <>
          {marketMode === "STOCKS" ? "Day Low:" : "24H Low:"}{" "}
          <span className="text-red-400">
            {priceLow24h != null
              ? `$${priceLow24h.toLocaleString(undefined, {
                  maximumFractionDigits: priceLow24h < 1 ? 8 : 2,
                })}`
              : "--"}
          </span>
        </>
      )}
    </p>

    <p className="whitespace-nowrap text-right text-xs font-medium text-zinc-400">
      {marketMode === "STOCKS"
        ? "US Stock Market"
        : marketMode === "SPOT"
        ? "Spot Market"
        : marketMode === "GLOBAL_FUTURES"
        ? "Global Futures"
        : "Futures Market"}{" "}
      · {selectedTimeframe} ·{" "}
      {now ? now.toLocaleTimeString() : "--:--:--"}
    </p>
  </div>
</div>

<div className="mb-2 hidden border-b border-zinc-800 pb-2 xl:block">

  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
<h2 className="text-xl font-black text-white">
  {marketMode === "STOCKS"
  ? selectedCoin
  : marketMode === "GLOBAL_FUTURES"
  ? `${getGlobalFuturesProductId(selectedCoin)?.split("_")[0] ?? selectedCoin}/USDC`
  : `${selectedCoin}/USD`}
</h2>

<p className="text-[26px] font-black tabular-nums text-white">
  {formattedPrice}
</p>

{priceChange24h != null && (
  <span
    className={`text-sm font-bold max-xl:basis-full max-xl:ml-[105px] max-xl:-mt-1 ${
      priceChange24h >= 0
        ? "text-green-400"
        : "text-red-400"
    }`}
  >
    {priceChange24h > 0 ? "+" : ""}
    {priceChange24h.toFixed(2)}%
  </span>
)}

{activeEngines.length > 0 && (
  <div className="ml-auto hidden self-center flex-wrap justify-end gap-1.5 xl:flex">
    {activeEngines.map((engineId) => (
      <div
        key={engineId}
        className="flex h-8 w-[110px] flex-col justify-center rounded-md border border-zinc-700 bg-[color:var(--tnx-simulator-control,#111827)] px-2"
      >
<p className="whitespace-nowrap text-[9px] font-semibold uppercase leading-3 tracking-wide text-zinc-400">
  {engineId === "trendBias"
    ? "Trend Bias"
    : engineId === "riskZone"
    ? "Risk Allocation"
    : engineId === "entryQuality"
    ? "Entry Quality"
    : "Exit Mgmt"}
</p>

{(() => {
  const percentText =
    engineData[engineId]?.match(/\d+%/)?.[0] ?? "--";

  const percentValue =
    percentText === "--"
      ? 0
      : Number(percentText.replace("%", ""));

  return (
    <p
      className={`text-base font-extrabold tabular-nums leading-none ${getEnginePercentColor(
        engineId,
        percentValue
      )}`}
    >
      {percentText}
    </p>
  );
})()}

      </div>
    ))}
  </div>
)}

        </div>

<div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
  <p className="text-sm text-zinc-500">
    {marketMode === "STOCKS"
      ? "US Stock Market"
      : marketMode === "SPOT"
      ? "Spot Market"
      : marketMode === "GLOBAL_FUTURES"
        ? "Global Futures"
        : "Futures Market"}{" "}
    · {selectedTimeframe}
  </p>

  {marketMode === "STOCKS" && (
    <div className="flex items-center gap-2">
      <span
        className={`text-xs font-bold ${
          stockMarketOpen ? "text-green-400" : "text-red-400"
        }`}
      >
        {stockMarketOpen ? "MARKET OPEN" : "MARKET CLOSED"}
      </span>

      {!stockMarketOpen && stockOpenCountdown && (
        <span className="text-xs text-zinc-500">
          Opens in {stockOpenCountdown}
        </span>
      )}
    </div>
  )}

  <p className="text-sm text-zinc-500">
    {now ? now.toLocaleTimeString() : "--:--:--"}
  </p>

  {(marketMode !== "STOCKS" || priceHigh24h != null || priceLow24h != null) && (
    <div className="ml-auto flex flex-col items-end gap-1 xl:ml-0 xl:flex-row xl:items-center xl:gap-4">
      <span className="hidden text-sm text-zinc-600 xl:inline">|</span>

      <p className="text-sm text-zinc-400">
        {marketMode === "STOCKS" ? "Day High:" : "24H High:"}{" "}
        <span className="text-green-400">
          {priceHigh24h != null
            ? `$${priceHigh24h.toLocaleString(undefined, {
                maximumFractionDigits: priceHigh24h < 1 ? 8 : 2,
              })}`
            : "--"}
        </span>
      </p>

      <span className="hidden text-sm text-zinc-600 xl:inline">|</span>

      <p className="text-sm text-zinc-400">
        {marketMode === "STOCKS" ? "Day Low:" : "24H Low:"}{" "}
        <span className="text-red-400">
          {priceLow24h != null
            ? `$${priceLow24h.toLocaleString(undefined, {
                maximumFractionDigits: priceLow24h < 1 ? 8 : 2,
              })}`
            : "--"}
        </span>

      </p>
    </div>
  )}
</div>
      </div>

      <div className="mb-1.5 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {favoriteTimeframes
            .slice()
            .sort(
              (a, b) =>
                ["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D", "1W", "1MO"].indexOf(a) -
                ["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D", "1W", "1MO"].indexOf(b)
            )
            .map((timeframe) => (
            <button
              key={timeframe}
              onClick={() => setSelectedTimeframe(timeframe)}
              className={`rounded-md border px-2 py-0 text-[11px] font-bold inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400 ${
                selectedTimeframe === timeframe
                  ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                  : "border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] text-zinc-400"
              }`}
            >
              {timeframe}
            </button>
          ))}

          {!favoriteTimeframes.includes(selectedTimeframe) && (
            <button
              type="button"
              onClick={() => setTimeframesOpen((prev) => !prev)}
              className="rounded-md border border-cyan-500 bg-cyan-500/10 px-2 py-0 text-[11px] font-bold text-cyan-400 inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400"
            >
              {selectedTimeframe}
            </button>
          )}

          <div ref={timeframesDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setTimeframesOpen((prev) => !prev)}
              className="rounded-md border border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-0 text-[11px] font-bold text-zinc-400 inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400"
            >
              ▼
            </button>

            {timeframesOpen && (
              <div className="absolute right-0 xl:left-0 xl:right-auto top-full z-50 mt-2 max-h-72 w-40 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 xl:bg-[color:var(--tnx-simulator-raised,#0f172a)] p-1 shadow-xl [scrollbar-width:thin] [scrollbar-color:#52525b_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-zinc-600">
                {["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D", "1W", "1MO"].map((timeframe) => (
                  <div
                    key={timeframe}
                    className="flex items-center rounded-md hover:bg-cyan-500/5 hover:ring-1 hover:ring-inset hover:ring-cyan-400/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTimeframe(timeframe);
                        setTimeframesOpen(false);
                      }}
                      className={`flex-1 rounded-md px-3 py-2 text-left text-xs hover:text-cyan-400 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
                        selectedTimeframe === timeframe
                          ? "text-cyan-400"
                          : "text-zinc-300"
                      }`}
                    >
                      {timeframe === "1MO"
                        ? "1 month"
                        : timeframe === "1W"
                        ? "1 week"
                        : timeframe.endsWith("M")
                        ? `${timeframe.slice(0, -1)} minute${timeframe === "1M" ? "" : "s"}`
                        : timeframe.endsWith("H")
                        ? `${timeframe.slice(0, -1)} hour${timeframe === "1H" ? "" : "s"}`
                        : "1 day"}
                    </button>

                    <button
                      type="button"
                      title={
                        favoriteTimeframes.includes(timeframe)
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      onClick={() => {
                        setFavoriteTimeframes((prev) =>
                          prev.includes(timeframe)
                            ? prev.filter((item) => item !== timeframe)
                            : prev.length < 7
                            ? [...prev, timeframe]
                            : prev
                        );
                      }}
                      className={`rounded-md px-3 py-2 text-base transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
                        favoriteTimeframes.includes(timeframe)
                          ? "text-yellow-400"
                          : "text-zinc-500 hover:text-yellow-400"
                      }`}
                    >
                      {favoriteTimeframes.includes(timeframe) ? "★" : "☆"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 xl:items-center">

          <div ref={toolsDropdownRef} className="relative hidden xl:block">
            <button
              onClick={() => {
                if (!toolsOpen) setEngineCloseSignal((prev) => prev + 1);
                setToolsOpen(!toolsOpen);
              }}
              className="group gap-2 rounded-md border border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-0 text-[11px] font-bold text-zinc-400 inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400"
            >
              <span>TOOLS</span>
              <span className="text-cyan-400">▾</span>
            </button>

            {toolsOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 w-60 max-w-[calc(100vw-32px)] rounded-xl border border-zinc-700 bg-zinc-900 xl:bg-[color:var(--tnx-simulator-raised,#0f172a)] p-2 shadow-2xl md:left-auto md:right-0">
                {[
                  { name: "Horizontal Line", icon: "━" },
                  { name: "Trend Line", icon: "╱" },
                  { name: "Fibonacci Retracement", icon: "≡" },
                  { name: "Price Range Measurement", icon: "↕" },
                ].map((tool) => (
                  <button
                    key={tool.name}
                    type="button"
                    onClick={() => {
                      onDrawingToolsChange(
                        selectedDrawingTools.includes(tool.name)
                          ? []
                          : [tool.name]
                      );
                    }}
                     className={`flex w-full cursor-pointer items-center gap-3 min-h-14 rounded-lg p-3 text-left transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
                       selectedDrawingTools.includes(tool.name)
                         ? "bg-cyan-500/10 text-cyan-400"
                         : "text-zinc-300 enabled:hover:bg-cyan-500/5 enabled:hover:text-cyan-400 enabled:hover:ring-1 enabled:hover:ring-inset enabled:hover:ring-cyan-400/60"
                    }`}
                  >
                     <span
                       className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg ${
                         selectedDrawingTools.includes(tool.name)
                           ? "bg-cyan-500/15 text-cyan-400"
                           : "bg-white/[0.06] text-cyan-400"
                       }`}
                     >
                       {tool.icon}
                     </span>
                    <span className="flex-1 text-xs font-semibold">
                      {tool.name}
                    </span>

                    <span
                      className={`text-cyan-400 transition-all duration-200 ${
                        selectedDrawingTools.includes(tool.name)
                          ? "scale-100 opacity-100"
                          : "scale-75 opacity-0"
                      }`}
                    >
                      ✓
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

<EngineSelector
  activeEngines={activeEngines}
  onToggleEngine={handleEngineToggle}
  engineData={engineData}
/>

<button
  onClick={() => setIndicatorPanel("VOLUME")}
  title="Volume"
  className={`rounded-md border px-2 py-0 text-[11px] font-bold inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400 ${
    indicatorPanel === "VOLUME"
      ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
      : "border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] text-zinc-400"
  }`}
>
  VOL
</button>

          <button
            onClick={() => setIndicatorPanel("RSI")}
            className={`rounded-md border px-2 py-0 text-[11px] font-bold inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400 ${
              indicatorPanel === "RSI"
                ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                : "border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] text-zinc-400"
            }`}
          >
            RSI
          </button>

          <button
            onClick={() =>
              chartInstanceRef.current?.timeScale().scrollToRealTime()
            }
            className="rounded-md border px-2 py-0 text-[11px] font-bold border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] text-zinc-400 inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400"
          >
            LIVE
          </button>

          <button
            type="button"
            onClick={onToggleSimulatorTheme}
            aria-label="Pure Black theme"
            aria-pressed={simulatorTheme === "black"}
            title={simulatorTheme === "classic" ? "Switch to Pure Black" : "Switch to Classic Dark"}
            className={
              "hidden xl:inline-flex xl:h-7 xl:w-8 items-center justify-center rounded-md border transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 " +
              (simulatorTheme === "black"
                ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                : "border-zinc-700 bg-[color:var(--tnx-simulator-control,#111827)] text-zinc-400")
            }
          >
            <Moon size={15} />
          </button>
        </div>
      </div>

<div className="relative mt-2 flex-1 rounded-xl overflow-hidden xl:min-h-0 xl:rounded-lg">

  <div
    ref={chartRef}
    className="h-[clamp(180px,calc(100dvh-310px),650px)] w-full xl:h-full"
  />

  <HorizontalLineLabelsOverlay
    chartInstanceRef={chartInstanceRef}
    candleSeriesRef={candleSeriesRef}
    chartRef={chartRef}
    horizontalLines={manualHorizontalLines}
    onSaveLabel={onSaveHorizontalLineLabel}
    onStartEditing={onStartHorizontalLineLabelEdit}
    onSetLabelPosition={onSetHorizontalLineLabelPosition}
  />

  <FibonacciLabelsOverlay
    chartInstanceRef={chartInstanceRef}
    candleSeriesRef={candleSeriesRef}
    fibonacciDrawingsRef={fibonacciDrawingsRef}
    pendingFibonacciPointRef={pendingFibonacciPointRef}
  />

  <PriceRangeMeasurementOverlay
    chartInstanceRef={chartInstanceRef}
    candleSeriesRef={candleSeriesRef}
    priceRangeDrawings={priceRangeDrawings}
    priceRangePreview={priceRangePreview}
    onDeletePriceRangeById={onDeletePriceRangeById}
  />

  {horizontalLineDeletePosition && (
    <button
      type="button"
      onClick={onDeleteHorizontalLine}
      style={{
        position: "absolute",
        left: horizontalLineDeletePosition.x,
        top: horizontalLineDeletePosition.y,
        transform: "translateY(-50%)",
      }}
      className="z-50 rounded-md border border-red-500/40 bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
    >
      Delete
    </button>
  )}

  {trendLineDeletePosition && (
    <button
      type="button"
      onClick={onDeleteTrendLine}
      style={{
        position: "absolute",
        left: trendLineDeletePosition.x,
        top: trendLineDeletePosition.y,
        transform: "translateY(-50%)",
      }}
      className="z-50 rounded-md border border-red-500/40 bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
    >
      Delete
    </button>
  )}

  {fibonacciDeletePosition && (
    <button
      type="button"
      onClick={onDeleteFibonacci}
      style={{
        position: "absolute",
        left: fibonacciDeletePosition.x,
        top: fibonacciDeletePosition.y,
        transform: "translateY(-50%)",
      }}
      className="z-50 rounded-md border border-red-500/40 bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
    >
      Delete
    </button>
  )}

  {priceRangeDeletePosition && (
    <button
      type="button"
      onClick={onDeletePriceRange}
      style={{
        position: "absolute",
        left: priceRangeDeletePosition.x,
        top: priceRangeDeletePosition.y,
        transform: "translateY(-50%)",
      }}
      className="z-50 rounded-md border border-red-500/40 bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
    >
      Delete
    </button>
  )}

<GabyChartOverlay
  highlights={gabyChartHighlights}
  candleSeriesRef={candleSeriesRef}
  chartContainerRef={chartRef}
  chartInstanceRef={chartInstanceRef}
/>

</div>

<div className="relative mt-2 w-full h-[40px] overflow-hidden rounded-lg border border-cyan-500/50 bg-zinc-900/80 hover:border-cyan-400 active:border-cyan-400 xl:hidden">
  <button
    type="button"
    onClick={() => setMobileView("ORDER")}
    style={{
      width: "calc(50% + 10px)",
      clipPath: "polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%)",
    }}
    className="absolute inset-y-0 left-0 flex items-center justify-center bg-cyan-500 pr-3 text-sm font-black text-black transition-none active:bg-cyan-600 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
  >
    Trade
  </button>

  <button
    type="button"
    onClick={onAskGaby}
    style={{
      width: "calc(50% + 10px)",
      clipPath: "polygon(20px 0, 100% 0, 100% 100%, 0 100%)",
    }}
    className="absolute inset-y-0 right-0 flex items-center justify-center bg-transparent pl-3 text-sm font-black text-cyan-300 hover:text-cyan-400 active:text-cyan-400 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
  >
    Ask Gaby
  </button>
</div>

    </div>
  );
}