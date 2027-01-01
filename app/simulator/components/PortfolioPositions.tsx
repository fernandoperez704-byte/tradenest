"use client";

import {
  formatPortfolioMoney,
  formatPortfolioPrice,
  formatPortfolioQuantity,
} from "../data/portfolioDisplay";

import type { AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";
import type { StockRiskSettings } from "../data/stockExecution";
import type { StockLimitOrder } from "../data/stockLimitOrders";

type PortfolioPositionsProps = {
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  positions: any;
  futuresPositions: any[];
  globalFuturesQuotes?: Partial<Record<string, {
    markPrice: number | null;
    tickSize?: number | null;
  }>>;
  onCloseGlobalFuturesPosition?: (
    positionId: string
  ) => { ok: true } | { ok: false; error: string };
  futuresPositionManagement: any;
  prices: any;
  averagePrices: any;
  stockPositions: Partial<Record<StockSymbol, number>>;
  stockPrices: Partial<Record<StockSymbol, number>>;
  stockAveragePrices: Partial<Record<StockSymbol, number>>;
  stockRiskSettings?: Partial<Record<StockSymbol, StockRiskSettings>>;
  stockPendingOrders?: StockLimitOrder[];
spotRiskSettings: any;
closeStockPosition: (stock: StockSymbol, price: number) => void;
closeSpotPosition: any;
  closeFuturesPosition: any;
  setMessage: (message: string) => void;
};

export default function PortfolioPositions({
  marketMode,
  positions,
  futuresPositions,
  globalFuturesQuotes,
  onCloseGlobalFuturesPosition,
  futuresPositionManagement,
  prices,
  averagePrices,
  stockPositions,
  stockPrices,
  stockAveragePrices,
  stockRiskSettings = {},
  stockPendingOrders = [],
spotRiskSettings,
closeStockPosition,
closeSpotPosition,
closeFuturesPosition,
setMessage,
}: PortfolioPositionsProps) {
  if (marketMode === "GLOBAL_FUTURES") {
    const format = (value: unknown, decimals = 12) =>
      typeof value === "number" && Number.isFinite(value)
        ? value.toLocaleString(undefined, {
            maximumFractionDigits: decimals,
          })
        : "—";



    return (
      <div className="space-y-2 max-h-[460px] xl:max-h-[520px] overflow-y-auto scrollbar-hide">
        {futuresPositions.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-3 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="font-bold text-zinc-300">No Futures Positions</p>
          </div>
        ) : futuresPositions.map(position => {
          const quote = globalFuturesQuotes?.[position.symbol];
          const current = quote?.markPrice;

          const price = (value: unknown) => {
            if (
              typeof value !== "number" ||
              !Number.isFinite(value)
            ) {
              return "—";
            }

            const tickSize = quote?.tickSize;

            const decimals =
              typeof tickSize === "number" &&
              Number.isFinite(tickSize) &&
              tickSize > 0
                ? Math.max(
                    2,
                    tickSize.toFixed(12)
                      .replace(/0+$/, "")
                      .split(".")[1]?.length ?? 0
                  )
                : value > 0 && value < 1
                  ? Math.min(
                      12,
                      Math.max(2, 3 - Math.floor(Math.log10(value)))
                    )
                  : 2;

            return `$${format(value, decimals)}`;
          };

          const pnl =
            typeof current === "number" && current > 0
              ? (current - position.entryPrice) *
                position.quantity *
                (position.side === "LONG" ? 1 : -1)
              : null;

          const marginEquity =
            pnl === null
              ? null
              : position.margin + pnl - (position.fundingPaid ?? 0);

          const maintenanceRequired =
            typeof current === "number" && current > 0
              ? current *
                position.quantity *
                position.maintenanceMarginRate
              : null;

          return (
            <div
              key={position.id}
              className="rounded-xl border border-cyan-500/30 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 p-3"
            >
              <div className="grid grid-cols-3 items-start gap-x-2 gap-y-2 break-words [&>div]:min-w-0 xl:flex xl:items-center xl:justify-between xl:gap-x-3">
                <div>
                  <p className="font-bold text-cyan-400">
                    {position.symbol}
                    <span className="ml-1 text-[10px] text-zinc-500">PERP</span>
                  </p>
                  <p className={`text-xs font-bold ${
                    position.side === "LONG"
                      ? "text-green-400"
                      : "text-red-400"
                  }`}>
                    {position.side}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-zinc-500">Quantity</p>
                  <p className="text-sm font-bold text-white">
                    {format(position.quantity)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-zinc-500">Entry</p>
                  <p className="text-sm font-bold text-white">
                    {price(position.entryPrice)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-zinc-500">Mark</p>
                  <p className="text-sm font-bold text-white">
                    {price(current)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-zinc-500">Margin / Lev.</p>
                  <p className="text-sm font-bold text-white">
                    {formatPortfolioMoney(position.margin)}
                    {" · "}
                    {format(position.leverage, 2)}x
                  </p>
                </div>

                <div>
                  <p className="text-xs text-zinc-500">Liq. (est.)</p>
                  <p className="text-sm font-bold text-red-400">
                    {price(position.liquidationPrice)}
                  </p>
                </div>

                <details className="text-xs">
                  <summary className="cursor-pointer font-bold text-zinc-400">
                    Risk Details
                  </summary>
                  <div className="mt-1 space-y-1">
                    <p className="text-green-400">
                      TP: {price(position.takeProfit)}
                    </p>
                    <p className="text-red-400">
                      SL: {price(position.stopLoss)}
                    </p>
                    <p className="text-zinc-400">
                      Notional: {formatPortfolioMoney(position.positionSize)}
                    </p>

                    <p className="text-zinc-400">
                      Margin equity:{" "}
                      {marginEquity === null
                        ? "—"
                        : `$${format(marginEquity, 2)}`}
                    </p>

                    <p className="text-zinc-400">
                      Maintenance:{" "}
                      {maintenanceRequired === null
                        ? "—"
                        : `$${format(maintenanceRequired, 2)}`}
                    </p>
                  </div>
                </details>

                <div>
                  <p className="text-xs text-zinc-500">Open P/L</p>
                  <p className={`text-sm font-bold ${
                    pnl === null
                      ? "text-zinc-500"
                      : pnl >= 0
                        ? "text-green-400"
                        : "text-red-400"
                  }`}>
                    {formatPortfolioMoney(pnl)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const result =
                      onCloseGlobalFuturesPosition?.(position.id);

                    if (result) {
                      setMessage(
                        result.ok ? "Position closed." : result.error
                      );
                    }
                  }}
                  className="col-span-1 min-h-[34px] w-full max-w-[100px] self-end justify-self-end rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white xl:w-auto"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">

      {(marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") &&
        futuresPositions.map((position, index) => (
          <div
            key={marketMode === "COINBASE_FUTURES"
              ? position.id ?? index
              : index}
            className={`bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-3 mb-3 ${
              marketMode === "COINBASE_FUTURES"
                ? "max-md:p-2.5 max-md:mb-2"
                : ""
            }`}
          >
            <div className={
  marketMode === "COINBASE_FUTURES"
    ? "grid grid-cols-3 gap-x-2 gap-y-2 md:grid-cols-5 md:gap-0 xl:flex xl:justify-between xl:gap-4 xl:items-center"
    : "grid grid-cols-2 md:grid-cols-5 xl:grid-cols-10 gap-3 items-center"
}>

<div className={marketMode === "COINBASE_FUTURES"
  ? "max-md:order-1 max-md:col-span-2 max-md:flex max-md:items-center max-md:gap-2"
  : ""}>
<p className="flex items-baseline whitespace-nowrap text-cyan-400 text-lg font-bold">
    {position.coin}
    {marketMode === "COINBASE_FUTURES" && (
      <span className="ml-1 text-xs text-zinc-500">PERP</span>
    )}
  </p>

  <p
    className={`text-sm mt-1 font-bold ${
      position.side === "LONG"
        ? "text-green-400"
        : "text-red-400"
    }`}
  >
    {position.side}
  </p>
</div>

{marketMode === "COINBASE_FUTURES" && (
  <div className="max-md:order-6">
    <p className="text-gray-400 text-xs">Contracts</p>
    <p className="text-sm font-bold text-cyan-400">
      {position.contracts ?? "—"}
    </p>
    <p className="hidden md:block text-xs text-zinc-500">
      {position.contractSize ?? "—"} {position.coin} each
    </p>
  </div>
)}

              <div className={marketMode === "COINBASE_FUTURES" ? "max-md:order-3" : ""}>
                <p className="text-gray-400 text-xs">Entry</p>

                <p className="text-sm font-bold text-white">
                  ${position.entryPrice.toFixed(2)}
                </p>
              </div>

              <div className={marketMode === "COINBASE_FUTURES" ? "max-md:order-4" : ""}>
                <p className="text-gray-400 text-xs">Current</p>

                <p className="text-sm font-bold text-white">
                  {prices[position.coin as AssetSymbol]
                    ? `$${prices[position.coin as AssetSymbol]!.toFixed(2)}`
                    : "Loading..."}
                </p>
              </div>

<div className={marketMode === "COINBASE_FUTURES"
  ? "max-md:hidden"
  : ""}>
  <p className="text-gray-400 text-xs">
    {marketMode === "COINBASE_FUTURES" ? "Notional" : "Position Size"}
  </p>

  <p className="text-sm font-bold text-white">
    ${(
      marketMode === "COINBASE_FUTURES"
        ? position.positionSize
        : position.margin * position.leverage
    ).toFixed(2)}
  </p>
</div>

              <div className={marketMode === "COINBASE_FUTURES"
  ? "max-md:order-5"
  : ""}>
                <p className="text-gray-400 text-xs">
                  Leverage
                </p>

                <p className="text-sm font-bold text-white">
                  {marketMode === "COINBASE_FUTURES"
  ? Number.isFinite(position.leverage)
    ? `${Number(position.leverage.toFixed(2))}x`
    : "—"
  : `${position.leverage}x`}
                </p>
              </div>

              <div className={marketMode === "COINBASE_FUTURES"
  ? "max-md:order-7 max-md:col-span-2"
  : ""}>
                <p className="text-gray-400 text-xs">
                  Liquidation
                </p>

                <p className="text-sm font-bold text-red-400">
                  {position.liquidationPrice
                    ? `$${position.liquidationPrice.toFixed(2)}`
                    : "N/A"}
                </p>
              </div>

<div className={marketMode === "COINBASE_FUTURES" ? "max-md:hidden xl:min-w-[120px]" : ""}>
  <p className="text-gray-400 text-xs font-bold uppercase">
    Risk
  </p>

                {(() => {
                  const current =
                    prices[position.coin as AssetSymbol];

                  if (!current) {
                    return (
                      <p className="text-sm font-bold text-zinc-500">
                        Loading price...
                      </p>
                    );
                  }

                  const tpDistance =
                    position.takeProfit != null
                      ? Math.abs(position.takeProfit - current)
                      : 0;

                  const slDistance =
                    position.stopLoss != null
                      ? Math.abs(current - position.stopLoss)
                      : 0;

                  const riskReward =
                    position.takeProfit != null &&
                    position.stopLoss != null &&
                    slDistance > 0
                      ? tpDistance / slDistance
                      : 0;

                  return (
                    <>
                      <p className="text-sm font-bold text-green-400">
                        TP:{" "}
                        {position.takeProfit != null
                          ? `$${tpDistance.toFixed(2)} away`
                          : "Not set"}
                      </p>

                      <p className="mt-1 text-sm font-bold text-red-400">
                        SL:{" "}
                        {position.stopLoss != null
                          ? `$${slDistance.toFixed(2)} away`
                          : "Not set"}
                      </p>

                      <p className="mt-1 text-sm font-bold text-cyan-400">
                        R/R:{" "}
                        {riskReward > 0
                          ? riskReward.toFixed(2)
                          : "N/A"}
                      </p>
                    </>
                  );
                })()}
              </div>
                            <div className={marketMode === "COINBASE_FUTURES"
  ? "max-md:order-2 max-md:text-right"
  : ""}>
                <p className="text-gray-400 text-xs font-bold uppercase">
                  Open P/L
                </p>

                {(() => {
                  const current =
                    prices[position.coin as AssetSymbol];

                  if (!current) {
                    return (
                      <p className="text-sm font-bold text-zinc-500">
                        Loading...
                      </p>
                    );
                  }

                  const pnl =
                    position.side === "LONG"
                      ? (current - position.entryPrice) *
                        position.quantity
                      : (position.entryPrice - current) *
                        position.quantity;

                  return (
                    <p
                      className={`text-base font-bold ${
                        pnl >= 0
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      ${pnl.toFixed(2)}
                    </p>
                  );
                })()}
              </div>

<div className={marketMode === "COINBASE_FUTURES"
  ? "max-md:order-8 max-md:col-span-2 max-md:border-t max-md:border-zinc-700/50 max-md:pt-1.5"
  : ""}>
  <p className={`text-gray-400 text-xs font-bold uppercase ${
    marketMode === "COINBASE_FUTURES" ? "max-md:hidden" : ""
  }`}>
    {marketMode === "COINBASE_FUTURES" ? "Margin Status" : "Margin"}
  </p>

{marketMode === "COINBASE_FUTURES" ? (() => {
  const allocated =
    typeof position.margin === "number" &&
    Number.isFinite(position.margin) &&
    position.margin >= 0
      ? position.margin
      : null;

  const required =
    typeof position.requiredMargin === "number" &&
    Number.isFinite(position.requiredMargin) &&
    position.requiredMargin > 0
      ? position.requiredMargin
      : null;

  const shortfall =
    allocated !== null && required !== null
      ? Math.max(0, required - allocated)
      : null;

  const coverage =
    allocated !== null && required !== null
      ? Math.min(100, allocated / required * 100)
      : null;

  const management =
    futuresPositionManagement[position.id];

  const observedAt = management?.marginHealthUpdatedAt;

  const healthMaximumAge =
    management?.marginHealthSource === "LIVE"
      ? 5_000
      : 120_000;

  const healthFresh =
    (
      management?.marginHealthSource === "LIVE" ||
      management?.marginHealthSource === "SNAPSHOT"
    ) &&
    typeof observedAt === "number" &&
    Number.isFinite(observedAt) &&
    Date.now() >= observedAt &&
    Date.now() - observedAt <= healthMaximumAge &&
    typeof management?.marginHealth === "number" &&
    Number.isFinite(management.marginHealth);

  const hasShortfall =
    position.marginCall === true ||
    (shortfall !== null && shortfall > 0.00000001);

  const status =
    healthFresh &&
    management?.marginStatus === "LIQUIDATION_DANGER"
      ? "LIQUIDATION DANGER"
      : hasShortfall
        ? "MARGIN CALL"
        : !healthFresh ||
            required === null ||
            allocated === null ||
            !management?.marginStatus
          ? "RISK DATA UNAVAILABLE"
          : management.marginStatus === "MARGIN_CALL"
            ? "MARGIN CALL"
            : management.marginStatus;

  const money = (value: number | null) =>
    value !== null
      ? `$${value.toFixed(2)}`
      : "—";

  return (
    <div className="mt-1 space-y-0.5 text-xs">
      <p className="font-bold text-white">
        Allocated: {money(allocated)}
      </p>
      {hasShortfall && (
        <p className="font-bold text-orange-400">
          Shortfall: {money(shortfall)}
        </p>
      )}
      <p className={`pt-1 font-black ${
        status === "LIQUIDATION DANGER"
          ? "text-red-400"
          : status === "MARGIN CALL"
            ? "text-orange-400"
            : status === "CAUTION"
              ? "text-yellow-400"
              : status === "SAFE"
                ? "text-green-400"
                : "text-zinc-500"
      }`}>
        {status}
      </p>

      <details className="pt-0.5">
        <summary className="cursor-pointer select-none font-medium text-cyan-400 hover:text-cyan-300">
          Details
        </summary>

        <div className="mt-1 space-y-0.5 text-zinc-300">

          <div className="md:hidden space-y-0.5">
            <p>
              Notional: {money(
                Number.isFinite(position.positionSize)
                  ? position.positionSize
                  : null
              )}
            </p>
            <p>
              Contract size: {position.contractSize ?? "—"} {position.coin}
            </p>
            <p className="text-green-400">
              TP: {typeof position.takeProfit === "number"
                ? money(position.takeProfit)
                : "Not set"}
            </p>
            <p className="text-red-400">
              SL: {typeof position.stopLoss === "number"
                ? money(position.stopLoss)
                : "Not set"}
            </p>
          </div>

          <p>
            Required: {money(required)}
          </p>

          {!hasShortfall && (
            <p>
              Shortfall: {money(shortfall)}
            </p>
          )}

          <p>
            Coverage: {coverage !== null
              ? `${coverage.toFixed(0)}%`
              : "—"}
          </p>

          <p>
            Health (est.): {healthFresh
              ? `${management.marginHealth.toFixed(0)}%`
              : "—"}
          </p>
        </div>
      </details>
    </div>
  );
})() : (
  <>
  <p
    className={`mt-1 text-sm font-bold ${
      (futuresPositionManagement[position.id]?.marginHealth ?? 100) > 50
        ? "text-green-400"
        : (futuresPositionManagement[position.id]?.marginHealth ?? 100) > 25
        ? "text-yellow-400"
        : (futuresPositionManagement[position.id]?.marginHealth ?? 100) > 10
        ? "text-orange-400"
        : "text-red-400"
    }`}
  >
    Health:{" "}
    {(
      futuresPositionManagement[position.id]?.marginHealth ?? 100
    ).toFixed(0)}
    %
  </p>

  <p
    className={`mt-1 text-xs font-black ${
      futuresPositionManagement[position.id]?.marginStatus === "SAFE"
        ? "text-green-400"
        : futuresPositionManagement[position.id]?.marginStatus === "CAUTION"
        ? "text-yellow-400"
        : futuresPositionManagement[position.id]?.marginStatus === "MARGIN_CALL"
        ? "text-orange-400"
        : "text-red-400"
    }`}
  >
    {futuresPositionManagement[position.id]?.marginStatus ?? "SAFE"}
  </p>
  </>
)}
</div>

              <div className={`col-span-full mt-2 flex shrink-0 justify-end xl:col-span-1 xl:mt-0 ${
  marketMode === "COINBASE_FUTURES"
    ? "max-md:order-9 max-md:col-span-1 max-md:mt-0 max-md:self-center"
    : ""
}`}>
                <button
                  onClick={() => {
                    const current =
                      prices[position.coin as AssetSymbol];

                    if (
                      !current &&
                      marketMode !== "COINBASE_FUTURES"
                    ) {
                      setMessage("Loading real market price...");
                      return;
                    }

                    const closing = closeFuturesPosition({
                      position,
                      exitPrice: current,
                      reason: "MANUAL",
                      index,
                    });

                    if (marketMode === "COINBASE_FUTURES") {
                      void closing.catch((error: unknown) => {
                        console.error(
                          "US Futures manual close failed:",
                          error
                        );
                      });
                    } else {
                      setMessage(
                        `Closed ${position.side} ${position.coin} manually`
                      );
                    }
                  }}
                  className="h-[34px] w-full rounded-lg bg-red-500 px-3 text-xs font-bold text-white transition-all hover:bg-red-400 xl:h-auto xl:w-auto xl:py-1.5"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ))}

      {(marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") &&
        futuresPositions.length === 0 && (
<div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
  <p className="text-base font-bold text-zinc-300">
    No Futures Positions
  </p>

  <p className="mt-1 text-sm text-zinc-500">
    Your open futures trades will appear here.
  </p>
</div>
        )}

      {marketMode === "SPOT" &&
        Object.entries(positions)
          .filter(([_, qty]) => Number(qty) > 0)
          .map(([coin, qty]) => {
const currentPrice =
  prices[coin as keyof typeof prices];

if (!currentPrice) return null;

const avgPrice =
  averagePrices[
    coin as keyof typeof averagePrices
  ];

const marketValue =
  Number(qty) * currentPrice;

const pnl =
  marketValue -
  Number(qty) * avgPrice;

            return (
              <div
                key={coin}
                className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-3 hover:border-cyan-500/40 transition-all duration-300"
              >
                <div className="grid grid-cols-3 break-words [&>div]:min-w-0 md:grid-cols-4 xl:grid-cols-8 gap-2 xl:gap-3 items-center">

                                  <div>
                    <p className="text-cyan-400 text-lg font-bold">
                      {coin}
                    </p>

                    <p className="text-gray-400 text-xs mt-1">
                      Position
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Quantity</p>

                    <p className="text-sm font-bold text-white">
                      {formatPortfolioQuantity(Number(qty))}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Market Price</p>

                    <p className="text-sm font-bold text-white">
                      {formatPortfolioPrice(currentPrice)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Market Value</p>

                    <p className="text-sm font-bold text-white">
                      {formatPortfolioMoney(marketValue)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Avg Cost</p>

                    <p className="text-sm font-bold text-white">
                      {formatPortfolioPrice(avgPrice)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">
                      Unrealized P/L
                    </p>

                    <p
                      className={`text-base font-bold ${
                        pnl >= 0
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      {formatPortfolioMoney(pnl)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">
                      TP / SL
                    </p>

                    {(() => {
                      const risk =
                        spotRiskSettings[
                          coin as AssetSymbol
                        ];

                      return (
                        <>
                          <p className="text-sm font-bold text-green-400">
                            TP:{" "}
                            {risk?.takeProfit != null
                              ? formatPortfolioPrice(risk.takeProfit)
                              : "Not set"}
                          </p>

                          <p className="mt-1 text-sm font-bold text-red-400">
                            SL:{" "}
                            {risk?.stopLoss != null
                              ? formatPortfolioPrice(risk.stopLoss)
                              : "Not set"}
                          </p>
                        </>
                      );
                    })()}
                  </div>

                  <div className="col-span-2 flex self-end justify-end xl:col-span-1 xl:self-auto">
                    <button
                      onClick={() => {
                        if (!currentPrice) return;

                        closeSpotPosition({
                          coin: coin as AssetSymbol,
                          quantity: Number(qty),
                          currentPrice,
                          reason: "MANUAL",
                        });
                      }}
                      className="h-[34px] w-full max-w-[100px] rounded-lg bg-red-500 px-3 text-xs font-bold text-white transition-all hover:bg-red-400 xl:h-auto xl:w-auto xl:py-1.5"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

      {marketMode === "SPOT" &&
        Object.values(positions).every(
          (qty) => Number(qty) === 0
        ) && (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="text-base font-bold text-zinc-300">
              No Open Positions
            </p>

            <p className="mt-1 text-sm text-zinc-500">
              Your active trades will appear here.
            </p>
          </div>
        )}

{marketMode === "STOCKS" &&
  Object.entries(stockPositions)
    .filter(([_, qty]) => Number(qty) > 0)
    .map(([symbol, qty]) => {
      const stock = symbol as StockSymbol;
      const quantity = Number(qty);
      const current = stockPrices[stock];
      const avgPrice = stockAveragePrices[stock];

      const validCurrent =
        typeof current === "number" &&
        Number.isFinite(current) &&
        current > 0;

      const validEntry =
        typeof avgPrice === "number" &&
        Number.isFinite(avgPrice) &&
        avgPrice > 0;

      const marketValue = validCurrent
        ? quantity * current
        : null;

      const pnl = validCurrent && validEntry
        ? quantity * (current - avgPrice)
        : null;

      const pnlPercent = pnl !== null && validEntry
        ? (pnl / (quantity * avgPrice)) * 100
        : null;

      const risk = stockRiskSettings[stock];

      const reservedShares = stockPendingOrders
        .filter(
          (order) =>
            order.symbol === stock &&
            order.side === "SELL"
        )
        .reduce((total, order) => total + order.quantity, 0);

      return (
        <div
          key={stock}
          className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-3 mb-3 max-md:p-2.5 max-md:mb-2"
        >
          <div className="grid grid-cols-3 gap-x-2 gap-y-2 md:grid-cols-5 md:gap-3 xl:flex xl:justify-between xl:gap-4 xl:items-center">

            <div className="max-md:order-1 max-md:col-span-2 max-md:flex max-md:items-center max-md:gap-2">
              <p className="text-cyan-400 text-lg font-bold">
                {stock}
              </p>
              <p className="text-sm font-bold text-green-400">
                LONG
              </p>
            </div>

            <div className="max-md:order-5">
              <p className="text-gray-400 text-xs">Shares</p>
              <p className="text-sm font-bold text-cyan-400">
                {quantity.toLocaleString()}
              </p>
            </div>

            <div className="max-md:order-3">
              <p className="text-gray-400 text-xs">Entry</p>
              <p className="text-sm font-bold text-white">
                {validEntry
                  ? formatPortfolioPrice(avgPrice)
                  : "—"}
              </p>
            </div>

            <div className="max-md:order-4">
              <p className="text-gray-400 text-xs">Current</p>
              <p className="text-sm font-bold text-white">
                {validCurrent
                  ? formatPortfolioPrice(current)
                  : "—"}
              </p>
            </div>

            <div className="max-md:hidden">
              <p className="text-gray-400 text-xs">Market Value</p>
              <p className="text-sm font-bold text-white">
                {formatPortfolioMoney(marketValue)}
              </p>
            </div>

            <div className="max-md:order-2 max-md:text-right">
              <p className="text-gray-400 text-xs font-bold uppercase">
                Open P/L
              </p>
              <p className={`text-sm font-bold ${
                pnl === null
                  ? "text-zinc-500"
                  : pnl >= 0
                    ? "text-green-400"
                    : "text-red-400"
              }`}>
                {formatPortfolioMoney(pnl)}
              </p>
              {pnlPercent !== null && (
                <p className={`text-xs ${
                  pnlPercent >= 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {pnlPercent > 0 ? "+" : ""}
                  {pnlPercent.toFixed(2)}%
                </p>
              )}
            </div>

            <div className="max-md:order-6 max-md:col-span-2">
              <p className="text-xs text-zinc-500">
                TP / SL
              </p>
              <p className="text-xs font-bold">
                <span className="text-green-400">
                  {risk?.takeProfit != null
                    ? formatPortfolioPrice(risk.takeProfit)
                    : "—"}
                </span>
                {" / "}
                <span className="text-red-400">
                  {risk?.stopLoss != null
                    ? formatPortfolioPrice(risk.stopLoss)
                    : "—"}
                </span>
              </p>
            </div>

            <div className="max-md:order-7 flex justify-end">
              <button
                type="button"
                disabled={!validCurrent || reservedShares > 0}
                title={reservedShares > 0
                  ? "Cancel pending sell orders before closing."
                  : undefined}
                onClick={() => {
                  if (validCurrent) {
                    closeStockPosition(stock, current);
                  }
                }}
                className="h-[34px] w-full rounded-lg bg-red-500 px-3 text-xs font-bold text-white transition-all hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-40 xl:h-auto xl:w-auto xl:py-1.5"
              >
                Close
              </button>
            </div>

          </div>

          <details className="mt-2">
            <summary className="cursor-pointer select-none text-xs font-medium text-cyan-400 hover:text-cyan-300">
              Details
            </summary>

            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-zinc-400 md:grid-cols-4">
              <p>Market value: {formatPortfolioMoney(marketValue)}</p>
              <p>Reserved shares: {reservedShares}</p>
              <p>Available shares: {Math.max(0, quantity - reservedShares)}</p>
              <p>Market: US Stocks</p>
            </div>
          </details>
        </div>
      );
    })}

{marketMode === "STOCKS" &&
  Object.values(stockPositions).every((qty) => Number(qty) === 0) && (
    <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
      <p className="text-base font-bold text-zinc-300">No Stock Positions</p>
      <p className="mt-1 text-sm text-zinc-500">Your open stock positions will appear here.</p>
    </div>
  )}

    </div>
  );
}