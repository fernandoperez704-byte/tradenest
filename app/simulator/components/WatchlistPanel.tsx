import { getGlobalFuturesProductId } from "@/lib/market/globalFuturesAssets";
import type { AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";

const stockLogoOverrides: Record<string, string> = {
  SPY: "/stocks/state-street.png",
  DIA: "/stocks/state-street.png",
  QQQ: "/stocks/QQQ.png",
  IWM: "/stocks/IWM.png",
  VTI: "/stocks/VTI.png",
};

const cryptoLogoOverrides: Record<string, string> = {
  HYPE: "https://coin-images.coingecko.com/coins/images/50882/large/hyperliquid.jpg?1729431300",
  TAO: "https://coin-images.coingecko.com/coins/images/28452/large/ARUsPeNQ_400x400.jpeg?1696527447",
  CRO: "https://coin-images.coingecko.com/coins/images/7310/large/CRO.png?1794186148",
  ENA: "https://coin-images.coingecko.com/coins/images/36530/large/ethena.png?1711701436",
  VVV: "https://coin-images.coingecko.com/coins/images/54023/large/VVV_Token_Transparent.png?1741856877",
  MORPHO: "https://coin-images.coingecko.com/coins/images/29837/large/Morpho-token-icon.png?1726771230",
  PUMP: "https://coin-images.coingecko.com/coins/images/67164/large/pump.jpg?1751949376",
  ASTER: "https://coin-images.coingecko.com/coins/images/69040/large/_ASTER.png?1757326782",
  WLD: "https://coin-images.coingecko.com/coins/images/31069/large/worldcoin.jpeg?1696529903",
  ONDO: "https://coin-images.coingecko.com/coins/images/26580/large/ONDO.png?1696525656",
  PEARL: "https://coin-images.coingecko.com/coins/images/102173580/large/pearl.png?1780324634",
  POL: "https://coin-images.coingecko.com/coins/images/32440/large/pol.png?1759114181",
  STRK: "https://coin-images.coingecko.com/coins/images/26433/large/starknet.png?1696525507",
  ZRO: "https://coin-images.coingecko.com/coins/images/28206/large/ftxG9_TJ_400x400.jpeg?1696527208",
};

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

  return (
    <div
      className={`bg-[#111827] border border-zinc-700 rounded-2xl p-3 xl:p-4 h-auto xl:h-[690px] flex flex-col overflow-hidden ${
        mobileView === "WATCHLIST" ? "block" : "hidden xl:flex"
      } ${
        tourStep === 1
          ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
          : ""
      }`}
    >
      

<div className="relative mb-3">
  <button
    onClick={() => setShowMarketMenu(!showMarketMenu)}
    className="flex w-full items-center justify-between rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-3 text-xs font-black text-white transition-all hover:border-cyan-500"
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
    <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-zinc-700 bg-[#0f172a] shadow-xl">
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

            <div className="mb-2">
  <h2 className="text-lg font-black text-white">
    Watchlist
  </h2>
</div>
<input
  type="text"
  placeholder="Search assets..."
  value={searchTerm}
onChange={(e) => setSearchTerm(e.target.value)}
  className="mb-3 w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500"
/>

            <div className="space-y-2 mt-1 flex-1 overflow-y-scroll scrollbar-hide pr-1">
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
                  className={`w-full rounded-xl border border-zinc-800 bg-[#0f172a] ${isScaledGlobalContract(coin.symbol) ? "px-2 py-3" : "p-3"} text-left transition-all duration-200 hover:border-cyan-500/40 hover:bg-[#111827] ${
                    selectedCoin === coin.symbol
? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
: "border-zinc-800 bg-[#0f172a] hover:bg-[#111827]"
                  }`}
                >
<div className={isScaledGlobalContract(coin.symbol)
  ? "flex flex-wrap items-start justify-between gap-1"
  : "flex items-start justify-between"}>

<div className={isScaledGlobalContract(coin.symbol)
  ? "flex min-w-0 items-center gap-1"
  : "flex items-center gap-2"}>

<img
  src={
    marketMode === "STOCKS"
      ? stockLogoOverrides[coin.symbol] ??
        `https://cdn.jsdelivr.net/gh/webclinic017/ticker-logo-icons@main/ticker_icons/${coin.symbol}.png`
      : cryptoLogoOverrides[coin.symbol]
      ? cryptoLogoOverrides[coin.symbol]
      : coin.symbol === "PEPE"
      ? "https://coin-images.coingecko.com/coins/images/29850/large/pepe-token.jpeg?1696528776"
      : coin.symbol === "RENDER"
      ? "https://coin-images.coingecko.com/coins/images/11636/large/rndr.png"
      : coin.symbol === "ARB"
      ? "https://coin-images.coingecko.com/coins/images/16547/large/arb.jpg?1721358242"
      : coin.symbol === "SUI"
      ? "https://coin-images.coingecko.com/coins/images/26375/large/sui_asset.jpeg"
      : `https://cdn.jsdelivr.net/gh/prasangapokharel/crypto-icons@v1.0.0/crypto/${coin.symbol.replace("USDT", "").toLowerCase()}.svg`
  }
  alt=""
  className={`shrink-0 rounded-full ${
    isScaledGlobalContract(coin.symbol) ? "h-6 w-6" : "h-7 w-7"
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

<div className="hidden h-7 w-7 shrink-0 rounded-full bg-zinc-600 text-center text-[8px] font-black leading-7 text-white">
  {marketMode === "STOCKS" ? coin.symbol : ""}
</div>

  <div>
    <p className={`font-black text-white ${
      isScaledGlobalContract(coin.symbol)
        ? "text-[11px] tracking-normal"
        : "text-sm tracking-wide"
    }`}>
      {marketMode === "GLOBAL_FUTURES"
        ? getGlobalFuturesProductId(coin.symbol)?.split("_")[0] ?? coin.symbol
        : coin.symbol}
    </p>
    <p className="text-xs text-zinc-500">{coin.name}</p>
  </div>
</div>

<div className={isScaledGlobalContract(coin.symbol)
  ? "ml-auto flex shrink-0 flex-col items-end gap-1 whitespace-nowrap"
  : "flex flex-col items-end gap-1"}>
<p
className={`text-xs font-bold ${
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
      className={`text-xs font-bold ${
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
    className="w-full rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-6 xl:flex xl:h-10 xl:items-center xl:justify-center xl:px-4 xl:py-0 text-base font-black text-cyan-300 shadow-[0_0_25px_rgba(34,211,238,0.18)] transition-all duration-300 hover:border-cyan-300 hover:bg-cyan-500/20 hover:shadow-[0_0_35px_rgba(34,211,238,0.28)]"
  >
    Ask Gaby
  </button>
</div>

</div>
  );
}