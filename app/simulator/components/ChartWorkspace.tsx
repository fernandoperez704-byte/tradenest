
import { useEffect, useMemo, useRef, useState } from "react";
import { EngineSelector, EngineType } from "./EngineSelector";
import { buildTrendAnalysis } from "../../../lib/traderDevelopment/trendAnalysis";
import { buildRiskAnalysis } from "../../../lib/traderDevelopment/riskAnalysis";
import { buildEntryQualityAnalysis } from "../../../lib/traderDevelopment/entryQualityAnalysis";
import { buildExitManagementAnalysis } from "../../../lib/traderDevelopment/exitManagementAnalysis";
import type { DetectedPattern } from "@/lib/patternRecognition";
import type { GabyChartHighlight } from "../types/gabyChartHighlight";
import PatternOverlay from "./PatternOverlay";
import GabyChartOverlay from "./GabyChartOverlay";
import FibonacciLabelsOverlay from "./drawingTools/FibonacciLabelsOverlay";
import HorizontalLineLabelsOverlay from "./drawingTools/HorizontalLineLabelsOverlay";
import PriceRangeMeasurementOverlay from "./drawingTools/PriceRangeMeasurementOverlay";
import type { PriceRangeMeasurement } from "./drawingTools/PriceRangeMeasurementTool";


type ChartWorkspaceProps = {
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

setSelectedCoin: (coin: any) => void;

  selectedCoin: string;
  currentPrice?: number;
  priceChange24h?: number | null;
  priceHigh24h?: number | null;
  priceLow24h?: number | null;
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS";
  selectedTimeframe: string;
  setSelectedTimeframe: (timeframe: string) => void;
  now: Date | null;
stockMarketOpen: boolean;
stockNextOpen: string | null;
indicatorPanel: "VOLUME" | "RSI";
setIndicatorPanel: (panel: "VOLUME" | "RSI") => void;

patternRecognitionEnabled: boolean;
setPatternRecognitionEnabled: (value: boolean) => void;
strongestPattern: DetectedPattern | null;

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
  onDrawingToolsChange: (tools: string[]) => void;
setShowSimulatorGaby: (value: boolean) => void;
gabyChartHighlights: GabyChartHighlight[];
tourStep: number | null;
};

export default function ChartWorkspace({
  reviews,
  mobileView,
  setMobileView,
searchTerm,
setSearchTerm,
watchlist,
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
patternRecognitionEnabled,
setPatternRecognitionEnabled,
strongestPattern,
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
onDrawingToolsChange,
setShowSimulatorGaby,
gabyChartHighlights,
tourStep,
}: ChartWorkspaceProps) {

const [activeEngines, setActiveEngines] = useState<EngineType[]>([]);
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

const [patInfoOpen, setPatInfoOpen] = useState(false);
const [engineCloseSignal, setEngineCloseSignal] = useState(0);

useEffect(() => {
  if (!patInfoOpen) return;

  const timeout = window.setTimeout(() => {
    setPatInfoOpen(false);
  }, 3000);

  return () => window.clearTimeout(timeout);
}, [patInfoOpen]);
const toolsDropdownRef = useRef<HTMLDivElement>(null);
const [selectedDrawingTools, setSelectedDrawingTools] = useState<string[]>([]);

useEffect(() => {
  onDrawingToolsChange(selectedDrawingTools);
}, [selectedDrawingTools, onDrawingToolsChange]);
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

function formatPatternName(
  patternType: DetectedPattern["type"]
) {
  const shortNames: Record<DetectedPattern["type"], string> = {
    DOUBLE_TOP: "D.Top",
    DOUBLE_BOTTOM: "D.Bot",
    HEAD_AND_SHOULDERS: "H&S",
    INVERSE_HEAD_AND_SHOULDERS: "I.H&S",
    BULL_FLAG: "B.Flag",
    BEAR_FLAG: "S.Flag",
    ASCENDING_TRIANGLE: "A.T",
    DESCENDING_TRIANGLE: "D.T",
    SYMMETRICAL_TRIANGLE: "S.T",
    RISING_WEDGE: "R.W",
    FALLING_WEDGE: "F.W",
  };

  return shortNames[patternType] ?? patternType;
}

return (
  <div
    className={`min-w-0 w-full bg-[#0f172a] border border-zinc-700 rounded-xl p-2 xl:rounded-2xl xl:p-4 h-auto xl:h-[690px] flex flex-col overflow-visible ${
      mobileView === "TRADE" ? "flex" : "hidden xl:flex"
    } ${
      tourStep === 2
        ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
        : ""
    }`}
  >

<div className="mb-3 grid grid-cols-[0.9fr_1.1fr] gap-2 xl:hidden">
  <button
    onClick={() => setMobileView("WATCHLIST")}
    className="flex h-[40px] items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 text-sm font-black text-cyan-300"
  >
    ← Back
  </button>

  <div className="relative">
    <input
      type="text"
      placeholder="Search assets..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      className="h-[40px] w-full min-w-0 rounded-xl border border-cyan-500/40 bg-[#0f172a] px-3 text-sm text-white placeholder:text-zinc-500 shadow-[0_0_14px_rgba(34,211,238,0.10)] transition-all duration-200 hover:border-cyan-400/60 hover:shadow-[0_0_20px_rgba(34,211,238,0.18)] focus:border-cyan-400 focus:shadow-[0_0_24px_rgba(34,211,238,0.28)] focus:outline-none"
    />

    {searchTerm.trim() !== "" && (
      <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto scrollbar-hide rounded-xl border border-zinc-700 bg-[#0f172a] shadow-xl">
        {watchlist
          .filter((coin) => {
            const search = searchTerm.toLowerCase();

            return (
              coin.symbol.toLowerCase().startsWith(search) ||
              coin.name.toLowerCase().startsWith(search)
            );
          })
          .slice(0, 6)
          .map((coin) => (
            <button
              key={coin.symbol}
              onClick={() => {
                setSelectedCoin(coin.symbol);
                setSearchTerm("");
              }}
              className="block w-full border-b border-zinc-800 px-3 py-2.5 text-left last:border-b-0 hover:bg-cyan-500/10"
            >
              <p className="text-sm font-black text-white">
                {coin.symbol}
              </p>

              <p className="text-xs text-zinc-500">
                {coin.name}
              </p>
            </button>
          ))}
      </div>
    )}
  </div>
</div>


<div className="mb-2 border-b border-zinc-800 pb-2 xl:hidden">
  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] grid-rows-[auto_auto_auto] items-center gap-x-2 gap-y-0.5">
    <div className="flex items-center gap-2 whitespace-nowrap">
      <h2 className="text-base font-black text-white">
        {marketMode === "STOCKS" ? selectedCoin : `${selectedCoin}/USD`}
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
      {marketMode !== "STOCKS" && (
        <>
          24H High:{" "}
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
      {marketMode !== "STOCKS" && (
        <>
          24H Low:{" "}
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
        : "Futures Market"}{" "}
      · {selectedTimeframe} ·{" "}
      {now ? now.toLocaleTimeString() : "--:--:--"}
    </p>
  </div>
</div>

<div className="mb-2 hidden border-b border-zinc-800 pb-2 xl:block">

  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
<h2 className="text-xl font-black text-white sm:text-2xl xl:text-2xl">
  {marketMode === "STOCKS" ? selectedCoin : `${selectedCoin}/USD`}
</h2>

<p className="text-xl font-black text-white sm:text-2xl xl:text-3xl">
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
  <div className="ml-auto hidden flex-wrap justify-end gap-1.5 xl:flex">
    {activeEngines.map((engineId) => (
      <div
        key={engineId}
        className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1 min-w-[110px]"
      >
<p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
  {engineId === "trendBias"
    ? "Trend Bias"
    : engineId === "riskZone"
    ? "Risk Allocation"
    : engineId === "entryQuality"
    ? "Entry Quality"
    : "Exit Management"}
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
      className={`text-xl font-extrabold leading-none ${getEnginePercentColor(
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

<div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
  <p className="text-sm text-zinc-500">
    {marketMode === "STOCKS"
      ? "US Stock Market"
      : marketMode === "SPOT"
      ? "Spot Market"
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

  {marketMode !== "STOCKS" && (
    <div className="ml-auto flex flex-col items-end gap-1 xl:ml-0 xl:flex-row xl:items-center xl:gap-4">
      <span className="hidden text-sm text-zinc-600 xl:inline">|</span>

      <p className="text-sm text-zinc-400">
        24H High:{" "}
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
        24H Low:{" "}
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
            .filter(
              (timeframe) =>
                marketMode !== "STOCKS" ||
                (timeframe !== "1W" && timeframe !== "1MO")
            )
            .sort(
              (a, b) =>
                ["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D", "1W", "1MO"].indexOf(a) -
                ["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D", "1W", "1MO"].indexOf(b)
            )
            .map((timeframe) => (
            <button
              key={timeframe}
              onClick={() => setSelectedTimeframe(timeframe)}
              className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-all ${
                selectedTimeframe === timeframe
                  ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                  : "border-zinc-700 bg-[#111827] text-zinc-400 hover:border-green-500 hover:text-green-400"
              }`}
            >
              {timeframe}
            </button>
          ))}

          {!favoriteTimeframes.includes(selectedTimeframe) && (
            <button
              type="button"
              onClick={() => setTimeframesOpen((prev) => !prev)}
              className="rounded-md border border-cyan-500 bg-cyan-500/10 px-2 py-1 text-[11px] font-bold text-cyan-400"
            >
              {selectedTimeframe}
            </button>
          )}

          <div ref={timeframesDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setTimeframesOpen((prev) => !prev)}
              className="rounded-md border border-zinc-700 bg-[#111827] px-3 py-1 text-[11px] font-bold text-zinc-400 hover:border-cyan-500 hover:text-cyan-400"
            >
              ▼
            </button>

            {timeframesOpen && (
              <div className="absolute right-0 xl:left-0 xl:right-auto top-full z-50 mt-2 max-h-72 w-40 overflow-y-auto rounded-lg border border-zinc-700 bg-[#0f172a] p-1 shadow-xl [scrollbar-width:thin] [scrollbar-color:#334155_#0f172a] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-[#0f172a] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-700">
                {(marketMode !== "STOCKS"
                  ? ["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D", "1W", "1MO"]
                  : ["1M", "5M", "15M", "30M", "1H", "2H", "4H", "6H", "1D"]
                ).map((timeframe) => (
                  <div
                    key={timeframe}
                    className="flex items-center rounded-md hover:bg-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTimeframe(timeframe);
                        setTimeframesOpen(false);
                      }}
                      className={`flex-1 px-3 py-2 text-left text-xs transition-colors ${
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
                      className={`px-3 py-2 text-base ${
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

        <div className="flex flex-wrap gap-1.5">

          <div ref={toolsDropdownRef} className="relative hidden xl:block">
            <button
              onClick={() => {
                if (!toolsOpen) setEngineCloseSignal((prev) => prev + 1);
                setToolsOpen(!toolsOpen);
              }}
              className="flex h-full items-center gap-2 rounded-md border border-zinc-700 bg-[#111827] px-3 py-2 text-[11px] font-bold text-zinc-400 transition-all hover:border-cyan-500 hover:text-cyan-400"
            >
              <span>TOOLS</span>
              <span className="text-cyan-400">▾</span>
            </button>

            {toolsOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 w-60 max-w-[calc(100vw-32px)] rounded-xl border border-white bg-[#0f172a] p-2 shadow-2xl md:left-auto md:right-0">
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
                      setSelectedDrawingTools((prev) =>
                        prev.includes(tool.name) ? [] : [tool.name]
                      );
                    }}
                     className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                       selectedDrawingTools.includes(tool.name)
                         ? "bg-cyan-500/10 text-cyan-400"
                         : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                     <span
                       className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg ${
                         selectedDrawingTools.includes(tool.name)
                           ? "bg-cyan-500/15 text-cyan-400"
                           : "bg-slate-800 text-cyan-400"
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

<div className="group relative flex items-stretch">
  <button
    onClick={() => {
      setPatternRecognitionEnabled(
        !patternRecognitionEnabled
      );

      if (window.innerWidth < 1280) {
        setPatInfoOpen(!patternRecognitionEnabled);
      }
    }}
    aria-label="TradeNestX Pattern Analysis Tool Beta"
    className={`h-full rounded-md border px-2 py-1 text-[11px] font-bold transition-all ${
      patternRecognitionEnabled
        ? "border-green-500 bg-green-500/15 text-green-400"
        : "border-zinc-700 bg-[#111827] text-zinc-400 hover:border-green-500 hover:text-green-400"
    }`}
  >
    {patternRecognitionEnabled ? "PAT ON" : "PAT OFF"}
  </button>


  <div
  className={`pointer-events-none absolute top-full left-0 xl:left-auto xl:right-0 z-50 mt-2 w-64 max-w-[calc(100vw-32px)] rounded-lg border border-cyan-500/40 bg-[#020817] p-3 text-left shadow-2xl ${
    patInfoOpen
      ? "visible opacity-100"
      : "invisible opacity-0 xl:group-hover:visible xl:group-hover:opacity-100"
  }`}
>
    <p className="mb-2 text-xs font-bold">
      <span className="text-white">TradeNest</span>
      <span className="text-cyan-400">X</span>
      <span className="text-white"> · PAT Beta</span>
    </p>
    <p className="text-xs leading-relaxed text-slate-200">
      PAT is currently in beta and under active development.
      Pattern detection and analysis may be incomplete or
      inaccurate as we continue improving the feature.
    </p>
    <p className="mt-2 text-[11px] text-zinc-400">
      For educational purposes only.
    </p>
  </div>
</div>

{patternRecognitionEnabled && strongestPattern && (
  <div
    className={`hidden items-center rounded-md border px-2.5 py-1.5 text-xs font-bold xl:flex ${
      strongestPattern.direction === "BULLISH"
        ? "border-green-500/40 bg-green-500/10 text-green-400"
        : strongestPattern.direction === "BEARISH"
        ? "border-red-500/40 bg-red-500/10 text-red-400"
        : "border-yellow-500/40 bg-yellow-500/10 text-yellow-400"
    }`}
  >
    <span
      title={`${strongestPattern.type.replaceAll("_", " ")} · ${
        strongestPattern.status === "CONFIRMED"
          ? "Confirmed"
          : "Forming"
      }`}
    >
      {formatPatternName(strongestPattern.type)}
      {" · "}
      {strongestPattern.confidence}%
    </span>
  </div>
)}

{patternRecognitionEnabled && !strongestPattern && (
  <div className="hidden items-center rounded-md border border-zinc-700 bg-[#111827] px-2.5 py-1.5 text-xs font-bold text-zinc-500 xl:flex">
    No pattern
  </div>
)}

<button
  onClick={() => setIndicatorPanel("VOLUME")}
  title="Volume"
  className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-all hover:border-green-500 hover:text-green-400 ${
    indicatorPanel === "VOLUME"
      ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
      : "border-zinc-700 bg-[#111827] text-zinc-400"
  }`}
>
  VOL
</button>

          <button
            onClick={() => setIndicatorPanel("RSI")}
            className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-all hover:border-green-500 hover:text-green-400 ${
              indicatorPanel === "RSI"
                ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                : "border-zinc-700 bg-[#111827] text-zinc-400"
            }`}
          >
            RSI
          </button>

          <button
            onClick={() =>
              chartInstanceRef.current?.timeScale().scrollToRealTime()
            }
            className="rounded-md border px-2 py-1 text-[11px] font-bold transition-all border-zinc-700 bg-[#111827] text-zinc-400 hover:border-green-500 hover:text-green-400"
          >
            LIVE
          </button>
        </div>
      </div>

<div className="relative mt-2 flex-1 rounded-xl overflow-hidden">

  <div
    ref={chartRef}
    className="h-[clamp(180px,calc(100dvh-310px),650px)] w-full xl:h-[470px]"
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
      className="z-50 rounded-md border border-red-500/40 bg-[#111827] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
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
      className="z-50 rounded-md border border-red-500/40 bg-[#111827] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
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
      className="z-50 rounded-md border border-red-500/40 bg-[#111827] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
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
      className="z-50 rounded-md border border-red-500/40 bg-[#111827] px-3 py-1.5 text-xs font-bold text-red-400 shadow-lg transition-all hover:border-red-400 hover:bg-red-500/10"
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

  <PatternOverlay
    pattern={
      patternRecognitionEnabled
        ? strongestPattern
        : null
    }
    chartInstanceRef={chartInstanceRef}
    candleSeriesRef={candleSeriesRef}
    chartContainerRef={chartRef}
  />

</div>

<div className="mt-2 grid grid-cols-2 gap-2 xl:hidden">
  <button
    onClick={() => setMobileView("ORDER")}
    className="flex h-[40px] items-center justify-center rounded-xl bg-cyan-500 px-4 text-base font-black text-black shadow-[0_0_18px_rgba(6,182,212,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400 hover:shadow-[0_0_28px_rgba(6,182,212,0.45)] active:translate-y-0 active:scale-[0.97] active:bg-cyan-600"
  >
    Trade
  </button>

  <button
    onClick={() => setShowSimulatorGaby(true)}
    className="flex h-[40px] items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 text-base font-black text-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-cyan-500/20 hover:shadow-[0_0_26px_rgba(34,211,238,0.28)] active:translate-y-0 active:scale-[0.97] active:bg-cyan-500/25"
  >
    Ask Gaby
  </button>
</div>

    </div>
  );
}