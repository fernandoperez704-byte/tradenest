"use client";
import TradeReviewChart from "./TradeReviewChart";
import TraderDevelopmentReport from "./TraderDevelopmentReport";
import GabyDynamicVisual from "./GabyDynamicVisual";
import type { GabyDiagram } from "@/lib/gaby/core/gabyDiagram";
import type { GabyMarketVisual } from "@/lib/gaby/core/gabyMarketVisual";
export type InfoPanelType = "WHITEPAPER" | "TRADE_REVIEW" | "TRADER_REPORT" | "MARKET_INFO" | "NEWS";

export type InfoPanelSection = {
  heading: string;
  body?: string;
  items?: string[];
};

export type InfoPanelContent = {
  type: InfoPanelType;
  title: string;
  subtitle?: string;
  image?: string;
  description?: string;
  sourceUrl?: string;
  visual?:
    | {
        type: "DYNAMIC";
        diagram: GabyDiagram;
      }
    | GabyMarketVisual
    | null;

  sections?: InfoPanelSection[];

  data?: unknown;
};

type Props = {
  content: InfoPanelContent | null;
  onClose?: () => void;
};

export default function InfoPanel({ content, onClose }: Props) {
  

if (!content) return null;

const panelData = content.data as any;

const review =
  content.type === "TRADE_REVIEW"
    ? panelData?.review?.engine ?? panelData?.engine ?? null
    : null;

const trade =
  content.type === "TRADE_REVIEW"
    ? panelData?.trade ?? null
    : null;

const entryPrice = Number(trade?.entryPrice);


const supportLevels =
  review?.marketAtEntry?.supportLevels ??
  trade?.tradeContext?.market?.supportLevels ??
  [];

const resistanceLevels =
  review?.marketAtEntry?.resistanceLevels ??
  trade?.tradeContext?.market?.resistanceLevels ??
  [];

const savedSupport =
  supportLevels
    .filter(
      (zone: any) =>
        typeof zone?.low === "number" &&
        typeof zone?.high === "number" &&
        zone.low <= entryPrice
    )
    .sort((a: any, b: any) => b.high - a.high)[0] ??
  review?.marketAtEntry?.nearestSupport ??
  trade?.tradeContext?.market?.nearestSupport ??
  null;

const savedResistance =
  resistanceLevels
    .filter(
      (zone: any) =>
        typeof zone?.low === "number" &&
        typeof zone?.high === "number" &&
        zone.high >= entryPrice
    )
    .sort((a: any, b: any) => a.low - b.low)[0] ??
  review?.marketAtEntry?.nearestResistance ??
  trade?.tradeContext?.market?.nearestResistance ??
  null;

  return (
                        <div className="mx-auto mt-3 w-full max-w-[1200px] rounded-none border-0 bg-black xl:border px-0 py-2 xl:ml-[420px] xl:w-[calc(100%-450px)] xl:max-w-none xl:rounded-2xl xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-panel,#111827)] xl:px-3 xl:py-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">Gaby Info</p>
          <h2 className="mt-1 text-lg font-bold text-white">{content.title}</h2>
          {content.subtitle && <p className="mt-1 text-sm text-zinc-400">{content.subtitle}</p>}
        </div>

        {onClose && <button type="button" onClick={onClose} className="h-7 rounded-md border border-zinc-800 bg-zinc-900/80 px-3 text-xs font-bold text-zinc-400 hover:border-cyan-400 hover:text-cyan-400 active:border-cyan-400 xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)]">Close</button>}
      </div>

<div className="
  max-h-[500px] overflow-y-auto pr-2 xl:max-h-[560px]
  [&::-webkit-scrollbar]:w-2
  [&::-webkit-scrollbar-track]:bg-transparent
  [&::-webkit-scrollbar-thumb]:rounded-full
  [&::-webkit-scrollbar-thumb]:bg-zinc-600
  hover:[&::-webkit-scrollbar-thumb]:bg-zinc-500
">

      {content.image && (
        <div className="mt-4 overflow-hidden rounded-lg border border-white/10">
          <img src={content.image} alt={content.title} className="h-auto w-full object-contain" />
        </div>
      )}

{content.description && <p className="mt-4 text-sm leading-6 text-zinc-300 xl:mt-2">{content.description}</p>}

{content.visual && (
  <GabyDynamicVisual
    diagram={content.visual.diagram}
    title={content.title}
    marketData={
      content.visual.type === "MARKET_DATA"
        ? content.visual
        : undefined
    }
  />
)}

{content.sections && content.sections.length > 0 && (
  <div className="mt-2 space-y-2">
    {content.sections.map((section, index) => (
      <div
        key={`${section.heading}-${index}`}
        className="border-t border-white/10 bg-transparent px-0 py-2 xl:rounded-lg xl:border xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:px-3"
      >
        <h3 className="text-sm font-bold text-white">
          {section.heading}
        </h3>

        {section.body && (
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            {section.body}
          </p>
        )}

        {section.items && section.items.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm text-zinc-300">
            {section.items.map((item, itemIndex) => (
              <li
                key={`${item}-${itemIndex}`}
                className="flex gap-2"
              >
                <span className="text-cyan-400">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    ))}
  </div>
)}

{content.type === "TRADE_REVIEW" &&
  review &&
  trade &&
  trade.entryPrice != null &&
  trade.exitPrice != null &&
  trade.closedAt &&
  trade.tradeContext?.createdAt && (
    <>
<TradeReviewChart
  coin={trade.coin || trade.symbol}
  mode={review.mode}
  timeframe={review.timeframe || "1M"}
openedAt={trade.tradeContext.createdAt}
closedAt={trade.closedAt}
        entryPrice={trade.entryPrice}
        exitPrice={trade.exitPrice}
        stopLoss={trade.stopLoss}
        takeProfit={trade.takeProfit}
        trend={
          review.marketAtEntry?.marketDirection ||
          trade.tradeContext?.market?.marketDirection ||
          null
        }
      support={
  review.side === "LONG" || review.side === "BUY"
    ? savedSupport
    : null
}
resistance={
  review.side === "SHORT" || review.side === "SELL"
    ? savedResistance
    : null
}
      />

    </>
)}

{content.type === "TRADE_REVIEW" && review && (
  <div className="mt-3 space-y-1.5 xl:mt-2 xl:space-y-1.5">
    {[
      {
        title: "Trade Details",
        items: [
          ["Mode", review.mode, "cyan"],
          ["Side", review.side, "cyan"],
          ["Result", review.result, review.result === "PROFIT" || review.result === "WIN" ? "green" : review.result === "LOSS" ? "red" : "zinc"],
          ["Timeframe", review.timeframe, "cyan"],
        ],
      },
      {
        title: "Performance",
        items: [
          ["Entry", money(review.entryPrice), "zinc"],
          ["Exit", money(review.exitPrice), "zinc"],
          ["P&L", money(review.pnl), Number(review.pnl) > 0 ? "green" : Number(review.pnl) < 0 ? "red" : "zinc"],
          ["Fees", money(review.totalFees), "zinc"],
        ],
      },
      {
        title: "Review",
        items: [
          ["Quality", review.finalQuality, review.finalQuality === "GOOD" ? "green" : review.finalQuality === "WEAK" ? "red" : "zinc"],
          ["Score", review.finalScore != null ? `${review.finalScore}/100` : "—", "zinc"],
          ["Entry Location", review.entryQuality, review.entryQuality === "GOOD" || review.entryQuality === "EXCELLENT" ? "green" : review.entryQuality === "POOR" ? "red" : "zinc"],
          ["Risk", review.riskLevel, review.riskLevel === "LOW" ? "green" : review.riskLevel === "HIGH" ? "red" : "zinc"],
        ],
      },
    ].map((section) => (
      <div key={section.title} className="border-t border-white/10 pt-2 xl:pt-1.5">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500 xl:mb-1 xl:text-zinc-400">
          {section.title}
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:gap-0 xl:divide-x xl:divide-zinc-800">
          {section.items.map(([label, value, tone]) => {
            const valueClass =
              tone === "green"
                ? "text-emerald-400"
                : tone === "red"
                ? "text-red-400"
                : tone === "cyan"
                ? "text-cyan-400"
                : "text-white";

            return (
              <div key={label} className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-2 xl:rounded-none xl:border-0 xl:bg-transparent xl:py-0 xl:first:pl-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 xl:text-xs xl:normal-case xl:tracking-normal xl:text-zinc-400 xl:leading-4">
                  {label}
                </p>
                <p className={`mt-0.5 text-sm font-black xl:leading-5 ${valueClass}`}>
                  {value ?? "—"}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    ))}
  </div>
)}

{content.type === "TRADER_REPORT" && (
  <TraderDevelopmentReport data={panelData} />
)}

{content.sourceUrl && content.type === "WHITEPAPER" && (
  <>
    <iframe
      src={`${content.sourceUrl}#page=1&zoom=page-fit`}
      title={content.title}
      className="mt-4 h-[500px] w-full rounded-lg border border-white/10 xl:hidden"
    />

    <iframe
      src={`${content.sourceUrl}#page=1&zoom=135`}
      title={content.title}
      className="mt-4 hidden h-[560px] w-full rounded-lg border border-white/10 xl:block"
    />
  </>
)}
</div>

</div>
  );
}

function money(v: any) {
  return typeof v === "number"
    ? `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
    : "—";
}