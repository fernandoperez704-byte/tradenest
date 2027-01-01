type PortfolioTabsProps = {
  activeBottomTab: "POSITIONS" | "HISTORY" | "ORDERS";
  setActiveBottomTab: (
    tab: "POSITIONS" | "HISTORY" | "ORDERS"
  ) => void;
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  scannerActive?: boolean;
  onScannerSelect?: () => void;
};

export default function PortfolioTabs({
  activeBottomTab,
  setActiveBottomTab,
  marketMode,
  scannerActive = false,
  onScannerSelect,
}: PortfolioTabsProps) {
  return (
    <div className="flex items-center justify-between mb-2 border-b border-zinc-800 pb-2 max-xl:pb-0">
      <div className="flex min-w-0 w-full items-center gap-5 max-xl:justify-between max-xl:overflow-x-auto scrollbar-hide xl:w-auto xl:gap-1.5">

        <button
          onClick={() => setActiveBottomTab("POSITIONS")}
          className={`whitespace-nowrap rounded-xl px-2 h-[34PX] max-xl:h-10 max-xl:shrink-0 max-xl:rounded-none max-xl:px-0 max-xl:text-sm max-xl:font-bold max-xl:tracking-normal max-xl:bg-transparent max-xl:active:opacity-70 text-[11px] tracking-wide font-black transition-all duration-200 xl:h-8 xl:rounded-md xl:border xl:px-4 xl:text-[13px] xl:font-bold xl:tracking-normal xl:transition-none ${
            !scannerActive && activeBottomTab === "POSITIONS"
              ? "max-xl:border-b-2 max-xl:border-cyan-400 max-xl:text-cyan-400 xl:border-cyan-500 xl:bg-cyan-500/10 xl:text-cyan-400"
              : "max-xl:border-b-2 max-xl:border-transparent max-xl:hover:text-cyan-400 xl:border text-zinc-400 hover:text-cyan-400 xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
          }`}
        >
{marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES" || marketMode === "GLOBAL_FUTURES"
  ? "Futures Positions"
  : marketMode === "STOCKS"
  ? "Stock Positions"
  : "Spot Positions"}
        </button>

        <button
          onClick={() => setActiveBottomTab("HISTORY")}
          className={`whitespace-nowrap rounded-xl px-2 h-[34PX] max-xl:h-10 max-xl:shrink-0 max-xl:rounded-none max-xl:px-0 max-xl:text-sm max-xl:font-bold max-xl:tracking-normal max-xl:bg-transparent max-xl:active:opacity-70 text-xs tracking-wide font-black transition-all duration-200 xl:h-8 xl:rounded-md xl:border xl:px-4 xl:text-[13px] xl:font-bold xl:tracking-normal xl:transition-none ${
            !scannerActive && activeBottomTab === "HISTORY"
              ? "max-xl:border-b-2 max-xl:border-cyan-400 max-xl:text-cyan-400 xl:border-cyan-500 xl:bg-cyan-500/10 xl:text-cyan-400"
              : "max-xl:border-b-2 max-xl:border-transparent max-xl:hover:text-cyan-400 xl:border text-zinc-400 hover:text-cyan-400 xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
          }`}
        >
{marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES" || marketMode === "GLOBAL_FUTURES"
  ? "Futures History"
  : marketMode === "STOCKS"
  ? "Stock History"
  : "Spot History"}
        </button>

        <button
          onClick={() => setActiveBottomTab("ORDERS")}
          className={`whitespace-nowrap rounded-xl px-2 h-[34PX] max-xl:h-10 max-xl:shrink-0 max-xl:rounded-none max-xl:px-0 max-xl:text-sm max-xl:font-bold max-xl:tracking-normal max-xl:bg-transparent max-xl:active:opacity-70 text-sm font-bold transition-all xl:h-8 xl:rounded-md xl:border xl:px-4 xl:text-[13px] xl:font-bold xl:tracking-normal xl:transition-none ${
            !scannerActive && activeBottomTab === "ORDERS"
              ? "max-xl:border-b-2 max-xl:border-cyan-400 max-xl:text-cyan-400 xl:border-cyan-500 xl:bg-cyan-500/10 xl:text-cyan-400"
              : "max-xl:border-b-2 max-xl:border-transparent max-xl:hover:text-cyan-400 xl:border text-zinc-400 xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
          }`}
        >
{marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES" || marketMode === "GLOBAL_FUTURES"
  ? "Futures Orders"
  : marketMode === "STOCKS"
  ? "Stock Orders"
  : "Spot Orders"}
        </button>

        {(marketMode === "SPOT" || marketMode === "STOCKS") && onScannerSelect && (
          <button
            type="button"
            onClick={onScannerSelect}
            className={`hidden whitespace-nowrap rounded-xl px-5 h-[34px] text-sm font-black tracking-wide transition-all duration-200 xl:block xl:h-8 xl:rounded-md xl:border xl:px-4 xl:text-[13px] xl:font-bold xl:tracking-normal xl:transition-none ${
              scannerActive
                ? "max-xl:border-b-2 max-xl:border-cyan-400 max-xl:text-cyan-400 xl:border-cyan-500 xl:bg-cyan-500/10 xl:text-cyan-400"
                : "max-xl:border-b-2 max-xl:border-transparent max-xl:hover:text-cyan-400 xl:border text-zinc-400 hover:text-cyan-400 xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:hover:border-cyan-400 xl:hover:text-cyan-400"
            }`}
          >
            Market Scanner
          </button>
        )}

      </div>
    </div>
  );
}