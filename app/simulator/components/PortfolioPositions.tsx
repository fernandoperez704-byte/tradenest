"use client";

import type { AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";

type PortfolioPositionsProps = {
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS";
  positions: any;
  futuresPositions: any[];
  futuresPositionManagement: any;
  prices: any;
  averagePrices: any;
  stockPositions: Partial<Record<StockSymbol, number>>;
  stockPrices: Partial<Record<StockSymbol, number>>;
  stockAveragePrices: Partial<Record<StockSymbol, number>>;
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
  futuresPositionManagement,
  prices,
  averagePrices,
  stockPositions,
  stockPrices,
  stockAveragePrices,
spotRiskSettings,
closeStockPosition,
closeSpotPosition,
closeFuturesPosition,
setMessage,
}: PortfolioPositionsProps) {

  return (
    <div className="space-y-4 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">

      {(marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") &&
        futuresPositions.map((position, index) => (
          <div
            key={index}
            className="bg-[#0f172a] border border-cyan-500/30 rounded-xl p-3 mb-3"
          >
            <div className={
  marketMode === "COINBASE_FUTURES"
    ? "grid grid-cols-2 md:grid-cols-5 xl:flex xl:justify-between xl:gap-4 xl:items-center"
    : "grid grid-cols-2 md:grid-cols-5 xl:grid-cols-10 gap-3 items-center"
}>

<div>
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
  <div>
    <p className="text-gray-400 text-xs">Contracts</p>
    <p className="text-sm font-bold text-cyan-400">
      {position.contracts ?? "—"}
    </p>
    <p className="text-xs text-zinc-500">
      {position.contractSize ?? "—"} {position.coin} each
    </p>
  </div>
)}

              <div>
                <p className="text-gray-400 text-xs">Entry</p>

                <p className="text-sm font-bold text-white">
                  ${position.entryPrice.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-gray-400 text-xs">Current</p>

                <p className="text-sm font-bold text-white">
                  {prices[position.coin as AssetSymbol]
                    ? `$${prices[position.coin as AssetSymbol]!.toFixed(2)}`
                    : "Loading..."}
                </p>
              </div>

<div>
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

              <div>
                <p className="text-gray-400 text-xs">
                  Leverage
                </p>

                <p className="text-sm font-bold text-white">
                  {position.leverage}x
                </p>
              </div>

              <div>
                <p className="text-gray-400 text-xs">
                  Liquidation
                </p>

                <p className="text-sm font-bold text-red-400">
                  {position.liquidationPrice
                    ? `$${position.liquidationPrice.toFixed(2)}`
                    : "N/A"}
                </p>
              </div>

<div className={marketMode === "COINBASE_FUTURES" ? "xl:min-w-[120px]" : ""}>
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
                            <div>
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

<div>
  <p className="text-gray-400 text-xs font-bold uppercase">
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
      <p className="text-zinc-300">
        Required: {money(required)}
      </p>
      <p className={
        hasShortfall
          ? "font-bold text-orange-400"
          : "text-zinc-400"
      }>
        Shortfall: {money(shortfall)}
      </p>
      <p className="text-zinc-300">
        Coverage: {coverage !== null
          ? `${coverage.toFixed(0)}%`
          : "—"}
      </p>
      <p className="text-zinc-300">
        Health (est.): {healthFresh
          ? `${management.marginHealth.toFixed(0)}%`
          : "—"}
      </p>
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

              <div className="col-span-full mt-2 flex shrink-0 justify-end xl:col-span-1 xl:mt-0">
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
<div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center">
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
                className="bg-[#0f172a] border border-cyan-500/30 rounded-xl p-3 hover:border-cyan-500/40 transition-all duration-300"
              >
                <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3 items-center">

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
                      {Number(qty).toFixed(6)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Market Price</p>

                    <p className="text-sm font-bold text-white">
                      ${currentPrice.toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Market Value</p>

                    <p className="text-sm font-bold text-white">
                      ${marketValue.toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Avg Cost</p>

                    <p className="text-sm font-bold text-white">
                      ${avgPrice.toFixed(2)}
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
                      ${pnl.toFixed(2)}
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
                              ? `$${risk.takeProfit.toFixed(2)}`
                              : "Not set"}
                          </p>

                          <p className="mt-1 text-sm font-bold text-red-400">
                            SL:{" "}
                            {risk?.stopLoss != null
                              ? `$${risk.stopLoss.toFixed(2)}`
                              : "Not set"}
                          </p>
                        </>
                      );
                    })()}
                  </div>

                  <div className="col-span-full mt-2 flex justify-end xl:col-span-1 xl:mt-0">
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
                      className="h-[34px] w-full rounded-lg bg-red-500 px-3 text-xs font-bold text-white transition-all hover:bg-red-400 xl:h-auto xl:w-auto xl:py-1.5"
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
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center">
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
      const current = stockPrices[stock];
      const avgPrice = stockAveragePrices[stock] ?? 0;
      if (!current) return null;

      const quantity = Number(qty);
      const marketValue = quantity * current;
      const pnl = marketValue - quantity * avgPrice;

      return (
        <div key={stock} className="bg-[#0f172a] border border-cyan-500/30 rounded-xl p-3">
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3 items-center">
            <div>
              <p className="text-cyan-400 text-lg font-bold">{stock}</p>
              <p className="text-gray-400 text-xs mt-1">Stock Position</p>
            </div>

            <div>
              <p className="text-gray-400 text-xs">Shares</p>
              <p className="text-sm font-bold text-white">{quantity.toFixed(6)}</p>
            </div>

            <div>
              <p className="text-gray-400 text-xs">Market Price</p>
              <p className="text-sm font-bold text-white">${current.toFixed(2)}</p>
            </div>

            <div>
              <p className="text-gray-400 text-xs">Market Value</p>
              <p className="text-sm font-bold text-white">${marketValue.toFixed(2)}</p>
            </div>

            <div>
              <p className="text-gray-400 text-xs">Avg Cost</p>
              <p className="text-sm font-bold text-white">${avgPrice.toFixed(2)}</p>
            </div>

            <div>
              <p className="text-gray-400 text-xs">Unrealized P/L</p>
              <p className={`text-base font-bold ${pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                ${pnl.toFixed(2)}
              </p>
            </div>

<div className="col-span-full mt-2 flex justify-end xl:col-span-1 xl:mt-0">
  <button
    onClick={() => closeStockPosition(stock, current)}
    className="h-[34px] w-full rounded-lg bg-red-500 px-3 text-xs font-bold text-white transition-all hover:bg-red-400 xl:h-auto xl:w-auto xl:py-1.5"
  >
    Close
  </button>
</div>

          </div>
        </div>
      );
    })}

{marketMode === "STOCKS" &&
  Object.values(stockPositions).every((qty) => Number(qty) === 0) && (
    <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center">
      <p className="text-base font-bold text-zinc-300">No Stock Positions</p>
      <p className="mt-1 text-sm text-zinc-500">Your open stock positions will appear here.</p>
    </div>
  )}

    </div>
  );
}