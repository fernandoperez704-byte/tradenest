import {
  formatPortfolioMoney,
  formatPortfolioPrice,
  formatPortfolioQuantity,
} from "../data/portfolioDisplay";

import type { Trade } from "../types/simulator";
import type { StockTrade } from "../hooks/useStockTrading";

import type {
  GlobalFuturesPosition,
} from "@/lib/market/globalFuturesExecution";

type PortfolioHistoryProps = {
  globalFuturesOpenPositions?: GlobalFuturesPosition[];
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  trades: Trade[];
  futuresHistory: any[];
  stockHistory: StockTrade[];
};

export default function PortfolioHistory({
  marketMode,
  trades,
  futuresHistory,
  globalFuturesOpenPositions = [],
  stockHistory,
}: PortfolioHistoryProps) {
  if (marketMode === "GLOBAL_FUTURES") {
    const globalHistory = [
      ...globalFuturesOpenPositions.map(position => ({
        ...position,
        status: "OPEN",
        pnl: null,
        exitPrice: null,
        closedAt: null,
        time: new Date(position.openedAt).toLocaleTimeString(),
      })),
      ...futuresHistory,
    ];
    const format = (value: unknown, decimals = 12) =>
      typeof value === "number" && Number.isFinite(value)
        ? value.toLocaleString(undefined, {
            maximumFractionDigits: decimals,
          })
        : "—";

    return (
      <div className="space-y-2 max-h-[460px] xl:max-h-[520px] overflow-y-auto scrollbar-hide">
        {globalHistory.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-3 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="font-bold text-zinc-300">No Futures History</p>
          </div>
        ) : globalHistory.map(trade => (
          <div
            key={`${trade.id}-${trade.closedAt ?? "open"}`}
            className="rounded-xl border border-cyan-500/30 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 p-3"
          >
            <div className="grid grid-cols-3 gap-x-2 gap-y-2 break-words [&>div]:min-w-0 xl:flex xl:items-start xl:justify-between xl:gap-x-3">
              <div>
                <p className="font-bold text-cyan-400">
                  {trade.symbol} PERP
                </p>
                <p className={`text-xs font-bold ${
                  trade.side === "LONG"
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {trade.side}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Quantity / Leverage</p>
                <p className="text-sm font-bold text-white">
                  {format(trade.quantity)} · {format(trade.leverage, 2)}x
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Entry</p>
                <p className="text-sm font-bold text-white">
                  ${format(trade.entryPrice)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Exit</p>
                <p className="text-sm font-bold text-white">
                  {trade.exitPrice == null
                    ? "—"
                    : `$${format(trade.exitPrice)}`}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Notional</p>
                <p className="text-sm font-bold text-white">
                  {formatPortfolioMoney(trade.positionSize)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Net P/L</p>
                <p className={`text-sm font-bold ${
                  trade.pnl == null
                    ? "text-zinc-400"
                    : trade.pnl >= 0
                      ? "text-green-400"
                      : "text-red-400"
                }`}>
                  {trade.pnl == null
                    ? "Open"
                    : formatPortfolioMoney(trade.pnl)}
                </p>

                {trade.pnl != null && (
                  <details className="mt-1 text-xs text-zinc-400">
                    <summary className="cursor-pointer">Details</summary>
                    <p>Gross: {formatPortfolioMoney(trade.grossPnl)}</p>
                    <p>Fees: {formatPortfolioMoney(trade.totalFees, 6)}</p>
                  </details>
                )}
              </div>

              <div>
                <p className="text-xs text-zinc-500">Status</p>
                <p className={`text-xs font-bold ${
                  trade.status === "OPEN"
                    ? "text-cyan-400"
                    : "text-white"
                }`}>
                  {trade.status}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Time</p>
                <p className="text-xs font-bold text-white">
                  {trade.time}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (["COINBASE_FUTURES"].includes(marketMode)) {
    function numeric(value: unknown): number | null {
      if (
        typeof value !== "number" &&
        !(typeof value === "string" && value.trim())
      ) {
        return null;
      }

      const number = Number(value);

      return Number.isFinite(number) ? number : null;
    }

    function money(value: unknown) {
      const number = numeric(value);

      return number === null
        ? "—"
        : `${number < 0 ? "-" : ""}$${Math.abs(number).toFixed(2)}`;
    }

    function leverage(value: unknown) {
      const number = numeric(value);

      return number !== null && number > 0
        ? `${Number(number.toFixed(2))}x`
        : "—";
    }

    function label(value: unknown) {
      return typeof value === "string" && value.trim()
        ? value
        : "—";
    }

    function isClosed(trade: any) {
      const status = String(trade.status ?? "").toUpperCase();

      return (
        [
          "TAKE PROFIT",
          "STOP LOSS",
          "LIQUIDATED",
          "MANUAL CLOSE",
          "CLOSED",
        ].includes(status) ||
        Boolean(trade.closedAt) ||
        ["TP", "SL", "MANUAL", "LIQUIDATION"]
          .includes(trade.closedReason) ||
        (numeric(trade.exitPrice) ?? 0) > 0 ||
        (
          status !== "OPEN" &&
          numeric(trade.pnl) !== null
        )
      );
    }

    function tradeStatus(trade: any) {
      if (!isClosed(trade)) {
        return trade.status === "OPEN"
          ? "ENTRY FILLED"
          : label(trade.status);
      }

      const reasons: Record<string, string> = {
        TP: "TAKE PROFIT",
        SL: "STOP LOSS",
        MANUAL: "MANUAL CLOSE",
        LIQUIDATION: "LIQUIDATED",
      };

      return (
        reasons[trade.closedReason] ??
        (
          typeof trade.status === "string" &&
          trade.status !== "OPEN"
            ? trade.status
            : "CLOSED"
        )
      );
    }

    const closedIds = new Set(
      futuresHistory
        .filter(
          (trade) =>
            isClosed(trade) &&
            typeof trade.id === "string" &&
            trade.id
        )
        .map((trade) => trade.id)
    );

    const visibleHistory = futuresHistory.filter(
      (trade) =>
        !(
          trade.status === "OPEN" &&
          !isClosed(trade) &&
          closedIds.has(trade.id)
        )
    );

    return (
      <div className="space-y-2 md:space-y-3 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">
        {visibleHistory.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="text-base font-bold text-zinc-300">
              No Futures History
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Futures trade history will appear here.
            </p>
          </div>
        ) : (
          visibleHistory.map((trade, index) => {
            const closed = isClosed(trade);
            const pnl = numeric(trade.pnl);
            const contracts = numeric(trade.contracts);
            const efficiency = numeric(
              trade.management?.exitEfficiency
            );

            return (
              <div
                key={trade.snapshotId ??
                  `${trade.id ?? index}-${trade.status ?? "record"}`}
                className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-2.5 md:p-3"
              >
                <div className="grid grid-cols-3 gap-x-3 gap-y-2 md:grid-cols-4 xl:grid-cols-8 xl:items-center">
                  <div className="col-span-2 md:col-span-1">
                    <p className={`font-bold ${
                      trade.side === "LONG"
                        ? "text-green-400"
                        : trade.side === "SHORT"
                          ? "text-red-400"
                          : "text-zinc-400"
                    }`}>
                      {label(trade.side)}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {label(trade.coin)} PERP
                    </p>
                  </div>

                  <div className="text-right md:text-left">
                    <p className="text-zinc-500 text-xs">
                      Net P/L
                    </p>
                    <p className={`text-sm font-bold ${
                      pnl === null || !closed
                        ? "text-zinc-500"
                        : pnl >= 0
                          ? "text-green-400"
                          : "text-red-400"
                    }`}>
                      {closed ? money(pnl) : "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-zinc-500 text-xs">Entry</p>
                    <p className="text-sm font-bold text-white">
                      {money(trade.entryPrice)}
                    </p>
                  </div>

                  <div>
                    <p className="text-zinc-500 text-xs">Exit</p>
                    <p className="text-sm font-bold text-white">
                      {money(trade.exitPrice)}
                    </p>
                  </div>

                  <div>
                    <p className="text-zinc-500 text-xs">
                      {closed ? "Close leverage" : "Leverage"}
                    </p>
                    <p className="text-sm font-bold text-white">
                      {leverage(trade.leverage)}
                    </p>
                  </div>

                  <div>
                    <p className="text-zinc-500 text-xs">
                      Contracts
                    </p>
                    <p className="text-sm font-bold text-white">
                      {contracts !== null &&
                        Number.isInteger(contracts) &&
                        contracts > 0
                        ? contracts
                        : "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-zinc-500 text-xs">
                      Status
                    </p>
                    <p className={`text-xs font-bold ${
                      trade.status === "LIQUIDATED" ||
                      trade.closedReason === "LIQUIDATION"
                        ? "text-red-400"
                        : closed
                          ? "text-cyan-400"
                          : "text-zinc-400"
                    }`}>
                      {tradeStatus(trade)}
                    </p>
                  </div>

                  <div className="xl:text-right">
                    <p className="text-zinc-500 text-xs">Time</p>
                    <p className="text-xs font-bold text-white">
                      {label(trade.time)}
                    </p>
                  </div>
                </div>

                <details className="mt-2">
                  <summary className="cursor-pointer select-none text-xs font-medium text-cyan-400 hover:text-cyan-300">
                    Details
                  </summary>

                  <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6 text-xs text-zinc-400">
                    <p>Entry notional: {money(trade.positionSize)}</p>

                    <p>Margin: {money(trade.margin)}</p>

                    <p>Gross P/L: {money(trade.grossPnl)}</p>

                    <p>Entry fee: {money(trade.entryFee)}</p>

                    <p>Exit fee: {money(trade.exitFee)}</p>

                    <p>Total fees: {money(trade.totalFees)}</p>

                    <p>
                      Contract size: {numeric(trade.contractSize) ?? "—"}
                      {" "}{label(trade.coin)}
                    </p>

                    <p>
                      TP: {money(trade.takeProfit)}
                    </p>

                    <p>
                      SL: {money(trade.stopLoss)}
                    </p>

                    <p>
                      Management: {label(
                        trade.management?.managementQuality
                      )}
                    </p>

                    <p>
                      Exit efficiency: {efficiency !== null
                        ? `${efficiency.toFixed(0)}%`
                        : "—"}
                    </p>

                    <p>
                      Exit quality: {label(
                        trade.exit?.exitQuality
                      )}
                    </p>
                  </div>
                </details>
              </div>
            );
          })
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">

      {marketMode === "FUTURES" ||
 marketMode === "COINBASE_FUTURES" ? (
        futuresHistory.length === 0 ? (
<div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
  <p className="text-base font-bold text-zinc-300">No Futures History</p>
  <p className="mt-1 text-sm text-zinc-500">Completed futures trades will appear here.</p>
</div>
        ) : (
          futuresHistory.map((trade, index) => (
            <div
              key={index}
              className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-3 hover:border-cyan-500/40 transition-all duration-300"
            >
              <div className={
  marketMode === "COINBASE_FUTURES"
    ? "grid grid-cols-2 gap-x-4 gap-y-3 items-start md:grid-cols-4 xl:flex xl:justify-between xl:gap-4"
    : "grid grid-cols-2 gap-x-4 gap-y-3 items-start md:grid-cols-4 xl:grid-cols-8 xl:gap-3 xl:items-center"
}>

                <div>
                  <p
                    className={`text-base font-black ${
                      trade.side === "LONG"
                        ? "text-green-400"
                        : "text-red-400"
                    }`}
                  >
                    {trade.side}
                  </p>

<p className="text-xs text-zinc-500">
  {trade.coin}
  {marketMode === "COINBASE_FUTURES" ? " PERP" : ""}
</p>
                </div>

<div>
  <p className="text-zinc-500 text-xs">
    {marketMode === "COINBASE_FUTURES" ? "Contracts" : "Margin"}
  </p>

  <p className="text-sm font-bold text-white">
    {marketMode === "COINBASE_FUTURES"
      ? trade.contracts ?? "—"
      : `$${trade.margin}`}
  </p>

  {marketMode === "COINBASE_FUTURES" && (
    <p className="text-xs text-zinc-500">
      {trade.contractSize ?? "—"} {trade.coin} each
    </p>
  )}
</div>

<div>
  <p className="text-zinc-500 text-xs">Entry</p>
  <p className="text-sm font-bold text-white">
    ${trade.entryPrice.toFixed(2)}
  </p>

{marketMode === "COINBASE_FUTURES" && (
  <p className="text-xs text-zinc-500">
    Exit: {trade.exitPrice != null ? `$${Number(trade.exitPrice).toFixed(2)}` : "—"}
  </p>
)}

</div>

                <div>
                  <p className="text-zinc-500 text-xs">
                    Leverage
                  </p>

                  <p className="text-sm font-bold text-white">
                    {trade.leverage}x
                  </p>
                </div>

<div>
  <p className="text-zinc-500 text-xs">
    {marketMode === "COINBASE_FUTURES" ? "Notional" : "Liquidation"}
  </p>

  <p className={`text-sm font-bold ${
    marketMode === "COINBASE_FUTURES" ? "text-white" : "text-red-400"
  }`}>
    {marketMode === "COINBASE_FUTURES"
      ? `$${Number(trade.positionSize ?? 0).toFixed(2)}`
      : trade.liquidationPrice != null
      ? `$${trade.liquidationPrice.toFixed(2)}`
      : "N/A"}
  </p>
</div>

                <div>
                  <p className="text-zinc-500 text-xs">
                    P/L
                  </p>

                  {trade.pnl !== undefined &&
                  trade.pnl !== null ? (
                    <>
                      <p
                        className={`text-sm font-bold ${
                          trade.pnl >= 0
                            ? "text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        ${Number(trade.pnl).toFixed(2)}
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Gross: $
                        {Number(
                          trade.grossPnl || 0
                        ).toFixed(2)}
                      </p>

                      <p className="text-xs text-zinc-500">
                        Fees: $
                        {Number(
                          trade.totalFees || 0
                        ).toFixed(2)}
                      </p>

{marketMode === "COINBASE_FUTURES" && (
  <p className="text-xs text-zinc-500">
    Closed: {trade.closedReason ?? "—"}
  </p>
)}

                    </>
                  ) : (
                    <p className="text-sm font-bold text-zinc-500">
                      Open
                    </p>
                  )}
                </div>

<div>
  <p className="text-zinc-500 text-xs">
    Management
  </p>

  {trade.management ? (
    <>
      <p className="text-sm font-bold text-cyan-400">
        {trade.management.managementQuality}
      </p>

      <p className="text-xs text-zinc-500">
        Exit Eff: {Number(trade.management.exitEfficiency || 0).toFixed(0)}%
      </p>

      {trade.exit && (
        <p className="text-xs text-zinc-400">
          Exit: {trade.exit.exitQuality}
        </p>
      )}
    </>
  ) : (
    <p className="text-sm font-bold text-zinc-500">
      N/A
    </p>
  )}
</div>

                <div className="text-left xl:text-right">
                  <p className="text-zinc-500 text-xs">
                    Time
                  </p>

                  <p className="text-sm font-bold text-white">
                    {trade.time}
                  </p>
                </div>

              </div>
            </div>
          ))
        )
      ) : marketMode === "STOCKS" ? (
        stockHistory.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="text-base font-bold text-zinc-300">
              No Stock History
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Completed stock trades will appear here.
            </p>
          </div>
        ) : (
          stockHistory.map((trade, index) => (
            <div
              key={index}
              className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-2.5 md:p-3 hover:border-cyan-500/40 transition-all"
            >
              <div className="grid grid-cols-3 gap-x-2 gap-y-2 items-start break-words [&>div]:min-w-0 md:grid-cols-4 xl:grid-cols-7 xl:gap-3 xl:items-center">

                <div className="max-md:col-span-2 max-md:order-1">
                  <p className="text-base font-black text-cyan-400">
                    {trade.symbol}
                  </p>
                  <p className={`text-xs font-bold ${
                    trade.type === "BUY"
                      ? "text-green-400"
                      : "text-red-400"
                  }`}>
                    {trade.type}
                  </p>
                </div>

                <div className="max-md:order-3">
                  <p className="text-zinc-500 text-xs">Shares</p>
                  <p className="text-sm font-bold text-white">
                    {trade.quantity.toLocaleString()}
                  </p>
                </div>

                <div className="max-md:order-4">
                  <p className="text-zinc-500 text-xs">Fill Price</p>
                  <p className="text-sm font-bold text-white">
                    {formatPortfolioPrice(trade.price)}
                  </p>
                </div>

                <div className="max-md:order-5">
                  <p className="text-zinc-500 text-xs">Value</p>
                  <p className="text-sm font-bold text-white">
                    {formatPortfolioMoney(trade.amount)}
                  </p>
                </div>

                <div className="max-md:order-2 max-md:text-right">
                  <p className="text-zinc-500 text-xs">Realized P/L</p>

                  {trade.type === "SELL" &&
                    typeof trade.pnl === "number" &&
                    Number.isFinite(trade.pnl) ? (
                    <p className={`text-sm font-bold ${
                      trade.pnl >= 0
                        ? "text-green-400"
                        : "text-red-400"
                    }`}>
                      {formatPortfolioMoney(trade.pnl)}
                    </p>
                  ) : (
                    <p className="text-sm font-bold text-zinc-500">
                      —
                    </p>
                  )}
                </div>

                <div className="max-md:order-6">
                  <p className="text-zinc-500 text-xs">Status</p>
                  <p className="text-sm font-bold text-green-400">
                    FILLED
                  </p>
                </div>

                <div className="max-md:order-7 max-md:col-span-2 text-left xl:text-right">
                  <p className="text-zinc-500 text-xs">Time</p>
                  <p className="text-sm font-bold text-white">
                    {trade.time}
                  </p>
                </div>

              </div>
            </div>
          ))
        )

      ) : (
        trades.length === 0 ? (
<div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-2 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
  <p className="text-base font-bold text-zinc-300">No Spot History</p>
  <p className="mt-1 text-sm text-zinc-500">Completed spot trades will appear here.</p>
</div>
        ) : (
          trades.map((trade, index) => (
            <div
              key={index}
              className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-3 hover:border-cyan-500/40 transition-all duration-300"
            >
              <div className="grid grid-cols-3 gap-x-2 gap-y-2 items-start break-words [&>div]:min-w-0 md:grid-cols-4 xl:grid-cols-7 xl:gap-3 xl:items-center">

                <div>
                  <p
                    className={`text-base font-black ${
                      trade.type === "BUY"
                        ? "text-green-400"
                        : "text-red-400"
                    }`}
                  >
                    {trade.type}
                  </p>

                  <p className="text-xs text-zinc-500">
                    {trade.coin}
                  </p>
                </div>

                <div>
                  <p className="text-zinc-500 text-xs">Amount</p>

                  <p className="text-sm font-bold text-white">
                    {formatPortfolioMoney(trade.amount)}
                  </p>
                </div>

                <div>
                  <p className="text-zinc-500 text-xs">Price</p>

                  <p className="text-sm font-bold text-white">
                    {formatPortfolioPrice(trade.price)}
                  </p>
                </div>



                <div>
                  <p className="text-zinc-500 text-xs">P/L</p>

                  {trade.type === "BUY" ? (
                    <p className="text-sm font-bold text-zinc-500">
                      Open
                    </p>
                  ) : (trade as any).pnl !== undefined &&
                    (trade as any).pnl !== null ? (
                    <>
                      <p
                        className={`text-sm font-bold ${
                          (trade as any).pnl >= 0
                            ? "text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        {formatPortfolioMoney((trade as any).pnl)}
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Gross: {formatPortfolioMoney((trade as any).grossPnl)}
                      </p>

                      <p className="text-xs text-zinc-500">
                        Fees: {formatPortfolioMoney((trade as any).totalFees, 6)}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm font-bold text-zinc-500">
                      N/A
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-zinc-500 text-xs">Status</p>

                  <p
                    className={`text-sm font-bold ${
                      trade.type === "BUY"
                        ? "text-green-400"
                        : "text-red-400"
                    }`}
                  >
                    {trade.type === "BUY" ? "OPEN" : "CLOSE"}
                  </p>
                </div>

<div>
  <p className="text-zinc-500 text-xs">Management</p>

  {trade.type === "BUY" ? (
    <p className="text-sm font-bold text-zinc-500">
      Open
    </p>
  ) : (trade as any).management ? (
    <>
<p className="text-sm font-bold text-cyan-400">
  {(trade as any).management.managementQuality}
</p>

<p className="text-xs text-zinc-500">
  Exit Eff: {Number((trade as any).management.exitEfficiency || 0).toFixed(0)}%
</p>

{(trade as any).review?.engine?.exit && (
  <p className="text-xs text-zinc-400">
    Exit: {(trade as any).review.engine.exit.exitQuality}
  </p>
)}
    </>
  ) : (
    <p className="text-sm font-bold text-zinc-500">
      N/A
    </p>
  )}
</div>

                <div className="text-left xl:text-right">
                  <p className="text-zinc-500 text-xs">Time</p>

                  <p className="text-sm font-bold text-white">
                    {trade.time}
                  </p>
                </div>

              </div>
            </div>
          ))
        )
      )}
    </div>
  );
}