import { getGlobalFuturesProductId } from "@/lib/market/globalFuturesAssets";
import type { AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";
import { getCryptoLogoUrl, getStockLogoUrl } from "../data/assetLogos";





type WatchlistPanelProps = {
  mobileView: "WATCHLIST" | "TRADE" | "ORDER";
  tourStep: number | null;

  selectedCoin: AssetSymbol | StockSymbol;
  setSelectedCoin: (coin: AssetSymbol | StockSymbol) => void;

  watchlist: {
  symbol: AssetSymbol | StockSymbol;
  name: string;
  price: number | undefined;
}[];

previousPrices: Partial<Record<AssetSymbol | StockSymbol, number>>;

priceChanges24h: Partial<Record<AssetSymbol | StockSymbol, number | null>>;

searchTerm: string;
setSearchTerm: (value: string) => void;

marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  hasLegacyOffshoreExposure: boolean;
setMarketMode: (
  mode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES"
) => void;

showMarketMenu: boolean;
setShowMarketMenu: (value: boolean) => void;

setActiveBottomTab: (
  tab: "POSITIONS" | "HISTORY" | "ORDERS"
) => void;

setMobileView: (
  view: "WATCHLIST" | "TRADE" | "ORDER"
) => void;

chartInstanceRef: React.MutableRefObject<any>;
chartRef: React.MutableRefObject<HTMLDivElement | null>;


showGabyHint: boolean;
onAskGaby: () => void;

};

export default function WatchlistPanel({
  mobileView,
  tourStep,
  selectedCoin,
  setSelectedCoin,
  
  watchlist,
  previousPrices,
  priceChanges24h,
searchTerm,
setSearchTerm,
marketMode,
  hasLegacyOffshoreExposure,
setMarketMode,
showMarketMenu,
setShowMarketMenu,
setActiveBottomTab,
setMobileView,
chartInstanceRef,
chartRef,

showGabyHint,
onAskGaby,
}: WatchlistPanelProps) {

  const isScaledGlobalContract = (symbol: string) =>
    marketMode === "GLOBAL_FUTURES" &&
    (symbol === "SHIB" || symbol === "PEPE");

  const marketButtonClass = (
    mode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES"
  ) =>
    `block w-full px-4 py-3 text-left text-sm font-bold ${
      marketMode === mode
        ? "bg-cyan-500/10 text-cyan-400"
        : "text-zinc-300 hover:bg-cyan-500/10 hover:text-cyan-400"
    }`;

  const mobileMarkets: {
    mode: WatchlistPanelProps["marketMode"];
    label: string;
  }[] = [
    { mode: "SPOT", label: "Crypto Spot" },
    { mode: "GLOBAL_FUTURES", label: "Global Futures" },
    { mode: "COINBASE_FUTURES", label: "US Futures" },
    { mode: "STOCKS", label: "US Stocks" },
  ];

  if (hasLegacyOffshoreExposure) {
    mobileMarkets.push({
      mode: "FUTURES",
      label: "Offshore Futures",
    });
  }

  return (
    <div
      className={`min-w-0 flex-col overflow-hidden bg-black h-auto max-xl:min-h-0 xl:h-[clamp(460px,calc(100dvh_-_132px),690px)] xl:rounded-2xl xl:border xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-panel,#111827)] xl:p-4 ${
        mobileView === "WATCHLIST" ? "flex" : "hidden xl:flex"
      } ${
        tourStep === 1
          ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
          : ""
      }`}
    >
      

<div className="relative mb-2 hidden xl:block">
  <button
    onClick={() => setShowMarketMenu(!showMarketMenu)}
    className="flex h-9 w-full items-center justify-between rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#111827)] px-3 text-xs font-black text-white transition-none hover:border-cyan-400 hover:text-cyan-400"
  >
<span className="whitespace-nowrap">
  {marketMode === "SPOT"
    ? "Crypto Spot"
    : marketMode === "FUTURES"
    ? "Offshore Futures"
: marketMode === "GLOBAL_FUTURES"
? "Global Futures"
: marketMode === "COINBASE_FUTURES"
? "US Futures"
: "US Stocks"}
</span>

    <span className="text-cyan-400">▼</span>
  </button>

  {showMarketMenu && (
    <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-raised,#0f172a)] shadow-xl">
      <button
        onClick={() => {
          setMarketMode("SPOT");
          
          setSelectedCoin("BTC");
          setActiveBottomTab("POSITIONS");
          setShowMarketMenu(false);
        }}
className={marketButtonClass("SPOT")}
>
  Crypto Spot
      </button>

      {(hasLegacyOffshoreExposure) && (
  <button
        onClick={() => {
          setMarketMode("FUTURES");
          
          setSelectedCoin("BTC");
          setActiveBottomTab("POSITIONS");
          setShowMarketMenu(false);
        }}
className={marketButtonClass("FUTURES")}
>
  Offshore Futures
      </button>
)}

      <button
          onClick={() => {
            setMarketMode("GLOBAL_FUTURES");
            setSelectedCoin("BTC");
            setActiveBottomTab("POSITIONS");
            setShowMarketMenu(false);
          }}
          className={marketButtonClass("GLOBAL_FUTURES")}
        >
          Global Futures
        </button>

<button
  onClick={() => {
    setMarketMode("COINBASE_FUTURES");
    setSelectedCoin("BTC");
    setActiveBottomTab("POSITIONS");
    setShowMarketMenu(false);
  }}
className={marketButtonClass("COINBASE_FUTURES")}
>
  US Futures
</button>

      <div className="border-t border-zinc-800" />

<button
  onClick={() => {
    setMarketMode("STOCKS");
    setActiveBottomTab("POSITIONS");
    setShowMarketMenu(false);
  }}
className={marketButtonClass("STOCKS")}
>
  US Stocks
</button>

      <button
        disabled
        className="block w-full cursor-not-allowed px-4 py-3 text-left text-sm font-bold text-zinc-600"
      >
        Options Coming Soon
      </button>
    </div>
  )}
</div>

            <div className="sr-only">
  <h2 className="text-lg font-black text-white">
    Watchlist
  </h2>
</div>
<input
  type="text"
  placeholder="Search assets..."
  aria-label="Search market assets"
  value={searchTerm}
onChange={(e) => setSearchTerm(e.target.value)}
  className="mt-3 mb-3 w-full max-xl:shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/80 max-xl:border-cyan-400/30 max-xl:shadow-[0_0_10px_rgba(34,211,238,0.10)] max-xl:focus:border-cyan-400 max-xl:focus:shadow-[0_0_14px_rgba(34,211,238,0.20)] xl:mt-0 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500 xl:mb-2 xl:h-9 xl:rounded-lg xl:border-cyan-400/30 xl:bg-[color:var(--tnx-simulator-control,#0f172a)] xl:py-0 xl:text-xs xl:shadow-[0_0_10px_rgba(34,211,238,0.10)] xl:focus:border-cyan-400 xl:focus:shadow-[0_0_14px_rgba(34,211,238,0.20)]"
/>

            <nav
  aria-label="Market selection"
  className="mb-3 flex min-w-0 max-xl:shrink-0 items-center gap-5 overflow-x-auto border-b border-zinc-800 scrollbar-hide xl:hidden"
>
  {mobileMarkets.map(({ mode, label }) => (
    <button
      key={mode}
      type="button"
      aria-pressed={marketMode === mode}
      onClick={() => {
        setShowMarketMenu(false);

        if (marketMode === mode) return;

        setMarketMode(mode);

        if (mode !== "STOCKS") {
          setSelectedCoin("BTC");
        }

        setActiveBottomTab("POSITIONS");
      }}
      className={
        "min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-0.5 py-3 text-sm font-bold transition-colors " +
        (marketMode === mode
          ? "border-cyan-400 text-cyan-400"
          : "border-transparent text-zinc-400 hover:text-white")
      }
    >
      {label}
    </button>
  ))}
</nav>

<div className="flex max-xl:shrink-0 items-center justify-between px-1 pb-1 pt-2 text-xs font-semibold text-zinc-500 xl:pt-1 xl:text-[11px]">
  <span>Asset</span>
  <span>
    {marketMode === "STOCKS"
      ? "Price / Daily Change"
      : "Price / 24h Change"}
  </span>
</div>

<div className="mt-1 min-h-0 flex-1 scrollbar-hide max-xl:overflow-y-auto max-xl:overscroll-y-contain max-xl:pb-[env(safe-area-inset-bottom)] xl:space-y-1.5 xl:overflow-y-scroll xl:pr-1">
              {watchlist
.filter((coin) => {
  const search = searchTerm.toLowerCase();

  return (
    coin.symbol.toLowerCase().startsWith(search) ||
    coin.name.toLowerCase().startsWith(search)
  );
})
  .map((coin) => (
                <button
                  key={coin.symbol}
                  onClick={() => {
  setSelectedCoin(coin.symbol);

if (window.innerWidth < 1280) {
  setMobileView("TRADE");
}

}}
                  className={`group w-full min-w-0 border-b border-zinc-800/70 px-1 py-3.5 text-left transition-colors duration-200 active:bg-cyan-500/10 xl:rounded-lg xl:border xl:border-white/10 xl:transition-none xl:hover:border-cyan-400 ${isScaledGlobalContract(coin.symbol) ? "xl:px-2 xl:py-2.5" : "xl:px-2 xl:py-3"} ${
                    selectedCoin === coin.symbol
? "bg-cyan-500/[0.06] xl:border-cyan-400/30 xl:bg-cyan-500/10 xl:text-cyan-400"
: "bg-transparent hover:bg-zinc-900/70 xl:hover:bg-[color:var(--tnx-simulator-control,#111827)]"
                  }`}
                >
<div className={isScaledGlobalContract(coin.symbol)
  ? "flex items-center justify-between gap-2 xl:flex-wrap xl:items-start xl:gap-1"
  : "flex items-center justify-between gap-2 xl:items-start xl:gap-0"}>

<div className={isScaledGlobalContract(coin.symbol)
  ? "flex min-w-0 items-center gap-3 xl:gap-1"
  : "flex min-w-0 items-center gap-3 xl:gap-2"}>

<img
  src={
    marketMode === "STOCKS"
      ? getStockLogoUrl(coin.symbol)
      : getCryptoLogoUrl(coin.symbol)
  }
  alt=""
  className={`shrink-0 rounded-full ${
    isScaledGlobalContract(coin.symbol) ? "h-9 w-9 xl:h-6 xl:w-6" : "h-9 w-9 xl:h-7 xl:w-7"
  }`}
onError={(e) => {
  const img = e.currentTarget;

  const logoFallbacks: Record<string, string> = {
    PEPE: "https://coin-images.coingecko.com/coins/images/29850/large/pepe-token.jpeg?1696528776",
    RENDER: "https://coin-images.coingecko.com/coins/images/11636/large/rndr.png",
    ARB: "https://coin-images.coingecko.com/coins/images/16547/large/arb.jpg?1721358242",
  };

  if (img.dataset.fallback !== "tried") {
    img.dataset.fallback = "tried";

    const fallbackUrl = logoFallbacks[coin.symbol];

    if (fallbackUrl) {
      img.src = fallbackUrl;
      return;
    }
  }

  img.style.display = "none";
  const fallback = img.nextElementSibling as HTMLElement;
  if (fallback) fallback.style.display = "block";
}}
/>

<div className="hidden h-9 w-9 shrink-0 rounded-full bg-zinc-600 text-center text-[9px] font-black leading-9 text-white xl:h-7 xl:w-7 xl:text-[8px] xl:leading-7">
  {marketMode === "STOCKS" ? coin.symbol : ""}
</div>

  <div className="min-w-0">
    <p className={`font-black text-white xl:group-hover:text-cyan-400 ${
      isScaledGlobalContract(coin.symbol)
        ? "text-base tracking-normal xl:text-[11px]"
        : "text-base tracking-normal xl:text-sm xl:tracking-wide"
    }`}>
      {marketMode === "GLOBAL_FUTURES"
        ? getGlobalFuturesProductId(coin.symbol)?.split("_")[0] ?? coin.symbol
        : coin.symbol}
    </p>
    <p className="truncate text-xs text-zinc-400 xl:whitespace-normal xl:text-zinc-500">{coin.name}</p>
  </div>
</div>

<div className={isScaledGlobalContract(coin.symbol)
  ? "flex shrink-0 flex-col items-end gap-0.5 whitespace-nowrap xl:ml-auto xl:gap-1"
  : "flex shrink-0 flex-col items-end gap-0.5 whitespace-nowrap xl:shrink xl:gap-1 xl:whitespace-normal"}>
<p
className={`text-sm font-bold tabular-nums xl:text-xs ${
  previousPrices[coin.symbol] != null && coin.price != null
    ? coin.price > previousPrices[coin.symbol]!
      ? "text-emerald-400"
      : coin.price < previousPrices[coin.symbol]!
      ? "text-red-400"
      : "text-zinc-300"
    : selectedCoin === coin.symbol
    ? "text-cyan-400"
    : "text-zinc-300"
}`}
>
{coin.price == null
  ? "Loading..."
  : coin.price >= 1000
  ? `$${coin.price.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    })}`
  : coin.price >= 1
  ? `$${coin.price.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    })}`
  : coin.price >= 0.01
  ? `$${coin.price.toLocaleString(undefined, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 5,
    })}`
: `$${coin.price.toLocaleString(undefined, {
    minimumFractionDigits: 8,
    maximumFractionDigits: 8,
  })}`}
    
</p>

{priceChanges24h[coin.symbol] != null && (
    <p
      title={
        marketMode === "STOCKS"
          ? "Daily change from previous trading session close"
          : "24-hour price change"
      }
      className={`text-xs font-semibold tabular-nums xl:font-bold ${
        priceChanges24h[coin.symbol]! >= 0
          ? "text-emerald-400"
          : "text-red-400"
      }`}
    >
      {priceChanges24h[coin.symbol]! > 0 ? "+" : ""}
      {priceChanges24h[coin.symbol]!.toFixed(2)}%
    </p>
  )}
</div>
</div>


                </button>
              ))}


</div>

<div className="relative hidden xl:block mt-3">
  {showGabyHint && (
    <div className="absolute -top-16 left-1/2 -translate-x-1/2 animate-bounce">
      <div className="relative rounded-xl border border-amber-400 bg-amber-400 px-4 py-3 text-sm font-black text-black shadow-[0_0_25px_rgba(251,191,36,0.35)]">
        Need help?

        <div className="absolute left-1/2 top-full -translate-x-1/2">
          <div className="h-0 w-0 border-l-[10px] border-r-[10px] border-t-[12px] border-l-transparent border-r-transparent border-t-amber-400" />
        </div>
      </div>
    </div>
  )}

  <button
    onClick={onAskGaby}
    className="flex h-9 w-full items-center justify-center rounded-lg border border-cyan-400/40 bg-[color:var(--tnx-simulator-control,#111827)] px-3 text-sm font-bold text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.10)] transition-colors hover:border-cyan-400 hover:text-cyan-400"
  >
    Ask Gaby
  </button>
</div>

</div>
  );
}