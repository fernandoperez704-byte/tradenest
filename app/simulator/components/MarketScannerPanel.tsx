"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getCryptoLogoUrl, getStockLogoUrl } from "../data/assetLogos";

import {
  loadScanner,
  type ScanResponse,
  type ScannerMarketMode,
} from "../data/marketScannerClient";

type SortMode =
  | "ASSET"
  | "DIRECTION"
  | "RSI"
  | "CHANGE"
  | "MOMENTUM"
  | "VOLUME";

type SortDirection = "ASC" | "DESC";

type DirectionFilter =
  | "ALL"
  | "BULLISH"
  | "BEARISH"
  | "TRANSITION";

const scannerColumns = [
  { label: "Asset", key: "ASSET" },
  { label: "Direction", key: "DIRECTION" },
  { label: "RSI", key: "RSI" },
  { label: "Daily change", key: "CHANGE" },
  { label: "Momentum", key: "MOMENTUM" },
  { label: "Volume", key: "VOLUME" },
] as const;

function ScannerAssetLogo({
  symbol,
  marketMode,
}: {
  symbol: string;
  marketMode: ScannerMarketMode;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-[9px] font-bold text-white"
      >
        {symbol.slice(0, 2)}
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
      width={20}
      height={20}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-5 w-5 shrink-0 rounded-full object-contain"
    />
  );
}

function directionColor(direction: string) {
  if (direction === "BULLISH") return "text-green-400";
  if (direction === "BEARISH") return "text-red-400";
  return "text-zinc-400";
}

function changeLabel(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export default function MarketScannerPanel({
  marketMode,
  onSelectSymbol,
  onClose,
}: {
  marketMode: ScannerMarketMode;
  onSelectSymbol: (symbol: string) => void;
  onClose: () => void;
}) {
  const [result, setResult] = useState<ScanResponse | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sort, setSort] = useState<SortMode>("ASSET");

  const [directionFilter, setDirectionFilter] =
    useState<DirectionFilter>("ALL");

  const tableScrollRef = useRef<HTMLDivElement>(null);

  function toggleDirection(filter: DirectionFilter) {
    setDirectionFilter(previous =>
      previous === filter ? "ALL" : filter
    );

    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0;
    }
  }

  const [sortDirection, setSortDirection] =
    useState<SortDirection>("ASC");

  function selectSort(
    mode: SortMode,
    toggle = false
  ) {
    if (toggle && mode === sort) {
      setSortDirection(previous =>
        previous === "ASC" ? "DESC" : "ASC"
      );
      return;
    }

    setSort(mode);

    setSortDirection(
      mode === "RSI" || mode === "CHANGE"
        ? "DESC"
        : "ASC"
    );
  }

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    loadScanner(marketMode)
      .then(data => {
        if (active) setResult(data);
      })
      .catch(error => {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Market scanner unavailable."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [marketMode]);

  const snapshot =
    result?.snapshot?.marketMode === marketMode
      ? result.snapshot
      : null;

  const rows = useMemo(() => {
    const items = [...(snapshot?.rows ?? [])];

    const directionOrder: Record<string, number> = {
      BULLISH: 0,
      TRANSITION: 1,
      BEARISH: 2,
    };

    const multiplier =
      sortDirection === "ASC" ? 1 : -1;

    return items.sort((a, b) => {
      if (a.available !== b.available) {
        return a.available ? -1 : 1;
      }

      let difference = 0;

      if (sort === "ASSET") {
        difference = a.symbol.localeCompare(b.symbol);
      } else if (a.available && b.available) {
        switch (sort) {
          case "DIRECTION":
            difference =
              (directionOrder[a.direction] ?? 3) -
              (directionOrder[b.direction] ?? 3);
            break;

          case "RSI":
            if (a.rsi === null && b.rsi !== null) return 1;
            if (b.rsi === null && a.rsi !== null) return -1;

            difference = (a.rsi ?? 0) - (b.rsi ?? 0);
            break;

          case "CHANGE":
            difference =
              a.dailyChangePercent - b.dailyChangePercent;
            break;

          case "MOMENTUM":
            difference = String(
              a.momentumStage ?? ""
            ).localeCompare(
              String(b.momentumStage ?? "")
            );
            break;

          case "VOLUME":
            if (a.volume == null && b.volume != null) return 1;
            if (b.volume == null && a.volume != null) return -1;

            difference = String(
              a.volume ?? ""
            ).localeCompare(
              String(b.volume ?? "")
            );
            break;
        }
      }

      return difference !== 0
        ? difference * multiplier
        : a.symbol.localeCompare(b.symbol);
    });
  }, [snapshot, sort, sortDirection]);

  const counts = {
    bullish: rows.filter(
      row => row.available && row.direction === "BULLISH"
    ).length,

    bearish: rows.filter(
      row => row.available && row.direction === "BEARISH"
    ).length,

    transition: rows.filter(
      row => row.available && row.direction === "TRANSITION"
    ).length,
  };

  const visibleRows = rows.filter(row =>
    directionFilter === "ALL" ||
    (row.available && row.direction === directionFilter)
  );

  return (
    <section className="min-w-0 rounded-xl border border-zinc-800 bg-[color:var(--tnx-simulator-panel,#0f172a)] p-3">

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">
            {marketMode === "STOCKS"
              ? "US Stocks & ETFs"
              : "Crypto Spot"} · Daily Scanner
          </h3>

          <p className="mt-1 text-[11px] text-zinc-400">
            {snapshot
              ? `${snapshot.analyzedAssets}/${snapshot.totalAssets} analyzed · ${
                  marketMode === "STOCKS"
                    ? snapshot.sessionDate
                    : new Date(
                        snapshot.dayStart - 86_400_000
                      ).toISOString().slice(0, 10)
                } ${
                  marketMode === "STOCKS"
                    ? "completed session"
                    : "UTC daily candle"
                }`
              : "Completed daily candles"}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close market scanner"
          title="Close market scanner"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-2xl text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
        >
          &times;
        </button>
      </div>

      {error && (
        <p className="py-4 text-center text-xs text-amber-400">
          {error}
        </p>
      )}

      {!loading && result?.status === "DISABLED" && (
        <p className="py-4 text-center text-xs text-zinc-400">
          Market scanner is unavailable.
        </p>
      )}

      {!snapshot && loading && (
        <p className="py-6 text-center text-xs text-zinc-400">
          Loading shared market analysis...
        </p>
      )}

      {result?.status === "REFRESHING" && (
        <p className="mt-3 text-xs text-cyan-400">
          A shared scan is in progress. Reopen the scanner shortly.
        </p>
      )}

      {snapshot && (
        <>
          <div className="my-3 flex flex-wrap items-center gap-2 text-xs">
            {([
              {
                key: "BULLISH",
                label: "Bullish",
                count: counts.bullish,
                inactive: "border-green-500/20 text-green-400 hover:bg-green-500/10",
                active: "border-green-400 bg-green-500/15 text-green-400",
              },
              {
                key: "BEARISH",
                label: "Bearish",
                count: counts.bearish,
                inactive: "border-red-500/20 text-red-400 hover:bg-red-500/10",
                active: "border-red-400 bg-red-500/15 text-red-400",
              },
              {
                key: "TRANSITION",
                label: "Transition",
                count: counts.transition,
                inactive: "border-zinc-700 text-zinc-400 hover:bg-zinc-700/30",
                active: "border-zinc-400 bg-zinc-700/40 text-white",
              },
            ] as const).map(filter => (
              <button
                key={filter.key}
                type="button"
                aria-pressed={directionFilter === filter.key}
                onClick={() => toggleDirection(filter.key)}
                className={`cursor-pointer rounded-lg border px-3 py-2 font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 ${
                  directionFilter === filter.key
                    ? filter.active
                    : filter.inactive
                }`}
              >
                {filter.label} {filter.count}
              </button>
            ))}

            <select
              aria-label="Sort scanner results"
              value={sort}
              onChange={event =>
                selectSort(event.target.value as SortMode)
              }
              className="ml-auto rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#111827)] p-2 text-xs text-zinc-300"
            >
              <option value="ASSET">Asset</option>
              <option value="DIRECTION">Direction</option>
              <option value="RSI">RSI</option>
              <option value="CHANGE">Daily change</option>
              <option value="MOMENTUM">Momentum</option>
              <option value="VOLUME">Volume</option>
            </select>
          </div>

          {visibleRows.length === 0 && (
            <p className="py-4 text-center text-xs text-zinc-400">
              No assets match this direction.
            </p>
          )}

          <div
            ref={tableScrollRef}
            className="education-scrollbar hidden max-h-[320px] overflow-auto xl:block"
          >
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[color:var(--tnx-simulator-raised,#111827)] text-zinc-400">
                <tr>
                  {scannerColumns.map(column => (
                    <th
                      key={column.key}
                      aria-sort={
                        sort === column.key
                          ? sortDirection === "ASC"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="p-3"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          selectSort(column.key, true)
                        }
                        className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded font-bold text-white transition-colors hover:text-cyan-400 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                      >
                        {column.label}

                        <span
                          aria-hidden="true"
                          className={
                            sort === column.key
                              ? "text-cyan-400"
                              : "text-zinc-500"
                          }
                        >
                          {sort === column.key
                            ? sortDirection === "ASC"
                              ? "\u2191"
                              : "\u2193"
                            : "\u2195"}
                        </span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleRows.map(row => (
                  <tr
                    key={row.symbol}
                    className="border-t border-zinc-800 hover:bg-cyan-500/5"
                  >
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => onSelectSymbol(row.symbol)}
                        className="flex items-center gap-2 font-black text-white hover:text-cyan-400"
                      >
                        <ScannerAssetLogo symbol={row.symbol} marketMode={marketMode} />
                        {row.symbol}
                      </button>
                    </td>

                    {row.available ? (
                      <>
                        <td className={`p-3 font-bold ${directionColor(row.direction)}`}>
                          {row.direction}
                        </td>

                        <td className="p-3 text-white">
                          {row.rsi?.toFixed(2) ?? "—"}
                        </td>

                        <td className={`p-3 font-bold ${
                          row.dailyChangePercent >= 0
                            ? "text-green-400"
                            : "text-red-400"
                        }`}>
                          {changeLabel(row.dailyChangePercent)}
                        </td>

                        <td className="p-3 text-zinc-300">
                          {String(row.momentumStage ?? "—").replace(/_/g, " ")}
                        </td>

                        <td className="p-3 text-zinc-300">
                          {String(row.volume ?? "—").replace(/_/g, " ")}
                        </td>
                      </>
                    ) : (
                      <td colSpan={5} className="p-3 text-zinc-500">
                        {row.reason}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="education-scrollbar max-h-[55vh] space-y-2 overflow-y-auto xl:hidden">
            {visibleRows.map(row => (
              <button
                key={row.symbol}
                type="button"
                onClick={() => onSelectSymbol(row.symbol)}
                className="w-full rounded-xl border border-zinc-800 bg-[color:var(--tnx-simulator-control,#111827)] p-3 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-black text-white">
                    <ScannerAssetLogo symbol={row.symbol} marketMode={marketMode} />
                    {row.symbol}
                  </span>

                  {row.available && (
                    <span className={`text-xs font-bold ${
                      directionColor(row.direction)
                    }`}>
                      {row.direction}
                    </span>
                  )}
                </div>

                {row.available ? (
                  <div className="mt-2 flex justify-between text-xs">
                    <span className="text-zinc-400">
                      RSI {row.rsi?.toFixed(2) ?? "—"}
                    </span>

                    <span className={
                      row.dailyChangePercent >= 0
                        ? "text-green-400"
                        : "text-red-400"
                    }>
                      {changeLabel(row.dailyChangePercent)}
                    </span>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-zinc-500">
                    {row.reason}
                  </p>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}