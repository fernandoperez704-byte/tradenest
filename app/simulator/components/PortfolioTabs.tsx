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
    <div className="flex items-center justify-between mb-2 border-b border-zinc-800 pb-2">
      <div className="grid w-full grid-cols-3 gap-2 xl:flex xl:w-auto">

        <button
          onClick={() => setActiveBottomTab("POSITIONS")}
          className={`whitespace-nowrap rounded-xl px-2 h-[34PX] text-[11px] xl:px-5 xl:text-sm tracking-wide font-black transition-all duration-200 ${
            !scannerActive && activeBottomTab === "POSITIONS"
              ? "bg-cyan-500 text-black"
              : "bg-[#18181b] text-zinc-400 border border-zinc-800 hover:text-cyan-400"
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
          className={`whitespace-nowrap rounded-xl px-2 h-[34PX] text-xs xl:px-5 xl:text-sm tracking-wide font-black transition-all duration-200 ${
            !scannerActive && activeBottomTab === "HISTORY"
              ? "bg-cyan-500 text-black"
              : "bg-[#18181b] text-zinc-400 border border-zinc-800 hover:text-cyan-400"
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
          className={`whitespace-nowrap rounded-xl px-2 h-[34PX] text-sm xl:px-5 xl:text-base font-bold transition-all ${
            !scannerActive && activeBottomTab === "ORDERS"
              ? "bg-cyan-500 text-black"
              : "bg-[#18181b] text-zinc-400 border border-white/10"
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
            className={`hidden whitespace-nowrap rounded-xl px-5 h-[34px] text-sm font-black tracking-wide transition-all duration-200 xl:block ${
              scannerActive
                ? "bg-cyan-500 text-black"
                : "bg-[#18181b] text-zinc-400 border border-zinc-800 hover:text-cyan-400"
            }`}
          >
            Market Scanner
          </button>
        )}

      </div>
    </div>
  );
}