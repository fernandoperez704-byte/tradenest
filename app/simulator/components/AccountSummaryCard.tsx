type AccountSummaryCardProps = {
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
balance: number;

spotUnrealizedPnl: number;
stockUnrealizedPnl: number;
futuresUnrealizedPnl: number;
globalFuturesUnrealizedPnl?: number;
totalPnlPercent: number;
  tourStep: number | null;
};

export default function AccountSummaryCard({
  marketMode,
balance,

spotUnrealizedPnl,
stockUnrealizedPnl,
futuresUnrealizedPnl,
globalFuturesUnrealizedPnl = 0,
totalPnlPercent,
  tourStep,
}: AccountSummaryCardProps) {
  return (
    <div
      className={`bg-black border-0 rounded-none px-1 py-2 max-xl:border-b max-xl:border-white/15 max-xl:pb-3 xl:bg-[color:var(--tnx-simulator-panel,#111827)] xl:border xl:border-zinc-700 xl:rounded-2xl xl:px-4 xl:py-3 ${
        tourStep === 5
          ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
          : ""
      }`}
    >
      <h2 className="sr-only">
        Account Summary
      </h2>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">

        <div className="col-span-2 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <span className="text-xs font-medium text-zinc-400">Cash Balance</span>

          <span className="text-xl font-black tabular-nums text-white">
            ${balance.toFixed(2)}
          </span>
        </div>


<div className="flex min-w-0 flex-col items-start gap-0.5">
  <span className="text-xs font-medium text-zinc-400">Open P/L</span>

  {(() => {
    const openPnl =
      marketMode === "SPOT"
        ? spotUnrealizedPnl
        : marketMode === "STOCKS"
        ? stockUnrealizedPnl
        : marketMode === "GLOBAL_FUTURES"
        ? globalFuturesUnrealizedPnl
        : futuresUnrealizedPnl;

    return (
      <span
        className={`text-sm font-bold tabular-nums ${
          openPnl >= 0 ? "text-green-400" : "text-red-400"
        }`}
      >
        ${openPnl.toFixed(2)}
      </span>
    );
  })()}
</div>

        <div className="flex min-w-0 flex-col items-end gap-0.5">
          <span className="text-xs font-medium text-zinc-400">
            Total Return
          </span>

          <span
            className={`text-sm font-bold tabular-nums ${
              totalPnlPercent >= 0
                ? "text-green-400"
                : "text-red-400"
            }`}
          >
            {totalPnlPercent.toFixed(2)}%
          </span>
        </div>

      </div>
    </div>
  );
}