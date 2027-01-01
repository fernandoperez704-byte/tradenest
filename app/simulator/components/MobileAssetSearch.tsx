"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { getCryptoLogoUrl, getStockLogoUrl } from "../data/assetLogos";

import {
  loadScanner,
  type ScanResponse,
} from "../data/marketScannerClient";

type DirectionFilter =
  | "ALL"
  | "BULLISH"
  | "BEARISH"
  | "TRANSITION";

type Props = {
  marketMode: string;
  searchTerm: string;
  setSearchTerm: (value: string) => void;

  watchlist: {
    symbol: string;
    name: string;
    price: number | undefined;
  }[];

  priceChanges: Partial<
    Record<string, number | null>
  >;

  onBack: () => void;
  onSelect: (symbol: string) => void;
};

function AssetLogo({
  symbol,
  marketMode,
}: {
  symbol: string;
  marketMode: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-[9px] font-black text-white">
        {symbol.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={
        marketMode === "STOCKS"
          ? getStockLogoUrl(symbol)
          : getCryptoLogoUrl(symbol)
      }
      alt=""
      width={28}
      height={28}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-7 w-7 shrink-0 rounded-full object-contain"
    />
  );
}

export default function MobileAssetSearch({
  marketMode,
  searchTerm,
  setSearchTerm,
  watchlist,
  priceChanges,
  onBack,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] =
    useState<DirectionFilter>("ALL");

  const [scan, setScan] =
    useState<ScanResponse | null>(null);

  const [loading, setLoading] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  const scannerMode =
    marketMode === "SPOT" || marketMode === "STOCKS"
      ? marketMode
      : null;

  const hasScanner = scannerMode !== null;

  useEffect(() => {
    setFilter("ALL");
  }, [marketMode]);

  // Retrieve shared facts only when mobile search opens.
  useEffect(() => {
    if (!open || !scannerMode) return;

    let active = true;

    setLoading(true);

    loadScanner(scannerMode)
      .then(result => {
        if (active) setScan(result);
      })
      .catch(() => {
        if (active) setScan(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, scannerMode]);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event: PointerEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setFilter("ALL");
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setFilter("ALL");
      }
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const currentDayStart =
    Math.floor(Date.now() / 86_400_000) * 86_400_000;

  const candidate = scan?.snapshot;

  const snapshot =
    candidate &&
    candidate.marketMode === scannerMode &&
    (
      scannerMode === "SPOT"
        ? candidate.dayStart === currentDayStart
        : Number(candidate.sessionValidUntil) > Date.now()
    )
      ? candidate
      : null;

  const directions = useMemo(() => {
    const result = new Map<string, string>();

    for (const row of snapshot?.rows ?? []) {
      if (row.available) {
        result.set(row.symbol, row.direction);
      }
    }

    return result;
  }, [snapshot]);

  const results = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return watchlist.filter(asset => {
      const matches =
        asset.symbol.toLowerCase().startsWith(query) ||
        asset.name.toLowerCase().startsWith(query);

      const matchesDirection =
        !hasScanner ||
        filter === "ALL" ||
        directions.get(asset.symbol) === filter;

      return matches && matchesDirection;
    });
  }, [watchlist, searchTerm, filter, directions, hasScanner]);

  return (
    <div
      ref={rootRef}
      className="relative mb-3 grid grid-cols-[64px_minmax(0,1fr)] gap-2 xl:hidden"
    >
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onBack();
        }}
        className="flex h-[40px] items-center justify-center bg-transparent px-1 text-sm font-bold text-cyan-400 hover:text-cyan-300 active:text-cyan-300 focus-visible:outline-cyan-400"
      >
        {"\u2190"} Back
      </button>

      <input
        type="text"
        placeholder="Search assets..."
        aria-label="Search market assets"
        aria-expanded={open}
        value={searchTerm}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={event => {
          setSearchTerm(event.target.value);
          setOpen(true);
        }}
        className="h-[40px] w-full min-w-0 rounded-xl border border-cyan-400/30 bg-zinc-900/80 px-3 text-sm text-white placeholder:text-zinc-500 shadow-[0_0_10px_rgba(34,211,238,0.10)] focus:border-cyan-400 focus:shadow-[0_0_14px_rgba(34,211,238,0.20)] focus:outline-none"
      />

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-zinc-700 bg-black shadow-xl">

          {hasScanner && (
            <div className="border-b border-zinc-800 p-2">
              <div className="grid grid-cols-4 gap-1">
                {([
                  ["ALL", "All"],
                  ["BULLISH", "Bullish"],
                  ["BEARISH", "Bearish"],
                  ["TRANSITION", "Transition"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    disabled={value !== "ALL" && !snapshot}
                    onClick={() => setFilter(value)}
                    className={`flex h-[34px] items-center justify-center rounded-lg border px-1 text-[12px] leading-none font-bold disabled:opacity-40 ${
                      filter === value
                        ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-300"
                        : value === "BULLISH"
                          ? "border-zinc-700 text-green-400"
                          : value === "BEARISH"
                            ? "border-zinc-700 text-red-400"
                            : "border-zinc-700 text-zinc-400"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {marketMode === "STOCKS" &&
                snapshot?.sessionDate && (
                  <p className="mt-2 text-[10px] text-zinc-500">
                    Completed session: {snapshot.sessionDate}
                  </p>
                )}

              {!snapshot && (
                <p className="mt-2 text-[10px] text-zinc-500">
                  {loading
                    ? "Loading daily direction..."
                    : "Daily direction unavailable"}
                </p>
              )}

              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(72px,0.65fr)_68px] gap-2 px-1 text-[12px] leading-[15px] font-semibold text-zinc-400">
                <span>Asset</span>
                <span className="text-center">
                  Daily direction
                </span>
                <span className="text-right">
                  {marketMode === "STOCKS"
                    ? "Quote change"
                    : "24H change"}
                </span>
              </div>
            </div>
          )}

          <div className="education-scrollbar max-h-[min(48dvh,360px)] overflow-y-auto">
            {results.map(asset => {
              const change = priceChanges[asset.symbol];
              const direction = directions.get(asset.symbol);

              return (
                <button
                  key={`${marketMode}:${asset.symbol}`}
                  type="button"
                  onClick={() => {
                    onSelect(asset.symbol);
                    setSearchTerm("");
                    setOpen(false);
                    setFilter("ALL");
                  }}
                  className={`grid w-full items-center gap-2 border-b border-zinc-800 px-3 py-2.5 text-left last:border-b-0 hover:bg-cyan-500/10 ${
                    hasScanner
                      ? "grid-cols-[minmax(0,1fr)_minmax(72px,0.65fr)_68px]"
                      : "grid-cols-[minmax(0,1fr)_68px]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AssetLogo
                      symbol={asset.symbol}
                      marketMode={marketMode}
                    />

                    <span className="min-w-0">
                      <span className="block truncate text-sm font-black text-white">
                        {asset.symbol}
                      </span>

                      <span className="block truncate text-[11px] text-zinc-500">
                        {asset.name}
                      </span>
                    </span>
                  </span>

                  {hasScanner && (
                    <span className={`whitespace-nowrap text-center text-[13px] leading-none font-bold ${
                      direction === "BULLISH"
                        ? "text-green-400"
                        : direction === "BEARISH"
                          ? "text-red-400"
                          : "text-zinc-400"
                    }`}>
                      {direction === "BULLISH"
                        ? "Bullish"
                        : direction === "BEARISH"
                          ? "Bearish"
                          : direction === "TRANSITION"
                            ? "Transition"
                            : "--"}
                    </span>
                  )}

                  <span className={`whitespace-nowrap text-right text-[clamp(12px,3.2vw,14px)] leading-none font-bold ${
                    change == null || !Number.isFinite(change)
                      ? "text-zinc-500"
                      : change >= 0
                        ? "text-green-400"
                        : "text-red-400"
                  }`}>
                    {change != null && Number.isFinite(change)
                      ? `${change > 0 ? "+" : ""}${change.toFixed(2)}%`
                      : "--"}
                  </span>
                </button>
              );
            })}

            {results.length === 0 && (
              <p className="p-4 text-center text-xs text-zinc-500">
                No matching assets.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}