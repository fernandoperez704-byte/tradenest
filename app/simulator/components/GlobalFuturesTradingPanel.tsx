"use client";

import { useEffect, useRef, useState } from "react";

import { getGlobalFuturesProductId } from "@/lib/market/globalFuturesAssets";

import {
  buildGlobalFuturesOrderPreview,
  getGlobalFuturesMaxOrder,
  getGlobalFuturesOrderPrice,
} from "@/lib/market/globalFuturesOrderPreview";

import {
  calculateGlobalFuturesExit,
  type GlobalFuturesSide,
} from "@/lib/market/globalFuturesOrderEconomics";

import type {
  GlobalFuturesMarketRequest,
} from "@/lib/market/globalFuturesExecution";

type ExecutionResult =
  | { ok: true }
  | { ok: false; error: string };

import type { GlobalFuturesMarketQuote } from "../hooks/useGlobalFuturesMarket";
import type { GlobalFuturesLiveStatus } from "../hooks/useGlobalFuturesLiveCandles";

type Props = {
  symbol: string;
  market: GlobalFuturesMarketQuote | null;
  balance: number;
  existingQuantity: number;
  existingMargin: number;

  message: string;
  setMessage: (message: string) => void;
  onOpenMarketOrder: (
    request: GlobalFuturesMarketRequest
  ) => ExecutionResult;

  nowMs: number;
  marketError: string | null;
  liveStatus: GlobalFuturesLiveStatus;
  onResetAccount: () => void;
  setMobileView: (view: "WATCHLIST" | "TRADE" | "ORDER") => void;
};

function format(
  value: number | null | undefined,
  decimals = 2,
  minimum = 0
) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString(undefined, {
        maximumFractionDigits: decimals,
        minimumFractionDigits: minimum,
      })
    : "—";
}

function Row({
  label,
  value,
  color = "text-white",
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-2 text-xs">
      <span className="text-zinc-400">{label}</span>
      <span className={`text-right font-bold ${color}`}>{value}</span>
    </div>
  );
}

export default function GlobalFuturesTradingPanel({
  symbol, market, balance, existingQuantity, existingMargin,
  onOpenMarketOrder, message, setMessage,
  nowMs, marketError, liveStatus, setMobileView, onResetAccount,
}: Props) {
  const [side, setSide] = useState<GlobalFuturesSide>("LONG");
  const [orderType, setOrderType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [amount, setAmount] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [leverage, setLeverage] = useState(1);

  const [showLeverageMenu, setShowLeverageMenu] =
    useState(false);

  const leverageMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showLeverageMenu) return;

    function handleOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !leverageMenuRef.current?.contains(event.target)
      ) {
        setShowLeverageMenu(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowLeverageMenu(false);
      }
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [showLeverageMenu]);
  const [takeProfit, setTakeProfit] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [maxSelected, setMaxSelected] = useState(false);


  const contract = market?.contractSymbol ??
    getGlobalFuturesProductId(symbol)?.split("_")[0] ?? symbol;

  const maxLeverage = Math.min(
    1000, Math.max(1, Math.floor(market?.maxLeverage ?? 1))
  );

  const selectedLeverage = Math.min(leverage, maxLeverage);

  const decimals = Math.max(
    2,
    (market?.tickSize ?? 0.01).toFixed(12)
      .replace(/0+$/, "").split(".")[1]?.length ?? 0
  );

  const price = (value: number | null | undefined) =>
    format(value, decimals);

  const money = (value: number | null | undefined) =>
    format(value, 2, 2);

  const draft = market ? {
    market, side, orderType,
    limitPrice: limitPrice === "" ? "" as const : Number(limitPrice),
    leverage: selectedLeverage,
    balance, existingQuantity, existingMargin, nowMs,
  } : null;

  const quoteCheck = draft
    ? getGlobalFuturesOrderPrice({
        ...draft, orderType: "MARKET", limitPrice: "",
      })
    : null;

  const midpoint =
    typeof market?.bid === "number" &&
    typeof market?.ask === "number" &&
    market.bid > 0 &&
    market.ask >= market.bid
      ? (market.bid + market.ask) / 2
      : null;

  function getMidLimitPrice(): number | null {
    if (!market || !draft || !quoteCheck?.ok || midpoint === null) {
      return null;
    }

    let tick = market.tickSize ?? 0;
    let threshold = -Infinity;

    for (const item of market.tickSizeSteps ?? []) {
      if (!item || typeof item !== "object") continue;

      const step = item as Record<string, unknown>;

      if (
        typeof step.above_price === "number" &&
        typeof step.tick_size === "number" &&
        Number.isFinite(step.above_price) &&
        Number.isFinite(step.tick_size) &&
        step.tick_size > 0 &&
        midpoint >= step.above_price &&
        step.above_price >= threshold
      ) {
        threshold = step.above_price;
        tick = step.tick_size;
      }
    }

    if (!Number.isFinite(tick) || tick <= 0) {
      return null;
    }

    const rounded = Number(
      (Math.round(midpoint / tick) * tick).toPrecision(15)
    );

    const candidates = [rounded, market.bid, market.ask]
      .filter((value): value is number =>
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
      )
      .sort(
        (a, b) => Math.abs(a - midpoint) - Math.abs(b - midpoint)
      );

    return candidates.find(value =>
      getGlobalFuturesOrderPrice({
        ...draft,
        orderType: "LIMIT",
        limitPrice: value,
      }).ok
    ) ?? null;
  }

  const midLimitPrice = getMidLimitPrice();

  function selectLimitShortcut(value: number | null | undefined) {
    if (
      orderType !== "LIMIT" ||
      !draft ||
      !quoteCheck?.ok ||
      typeof value !== "number"
    ) {
      return;
    }

    const result = getGlobalFuturesOrderPrice({
      ...draft,
      orderType: "LIMIT",
      limitPrice: value,
    });

    if (!result.ok) {
      setMessage(result.error);
      return;
    }

    setLimitPrice(String(value));
    setMessage("");
  }

  const maxPreview = maxSelected && draft
    ? getGlobalFuturesMaxOrder(draft)
    : null;

  const preview = maxSelected
    ? maxPreview
    : draft && amount !== ""
    ? buildGlobalFuturesOrderPreview({
        ...draft, marginBudget: Number(amount),
      })
    : null;

  const facts = preview?.ok ? preview : null;

  const displayedAmount = maxSelected && maxPreview?.ok
    ? maxPreview.marginBudget.toLocaleString("en-US", {
        useGrouping: false,
        maximumFractionDigits: 8,
      })
    : amount;

  function changeAmount(value: string) {
    setAmount(value);
    setMaxSelected(false);
    setMessage("");
  }

  function selectMax() {
    if (!draft) return;
    const result = getGlobalFuturesMaxOrder(draft);

    if (!result.ok) {
      setMessage(result.error);
      return;
    }

    setAmount(String(result.marginBudget));
    setMaxSelected(true);
    setMessage("");
  }

  function targetPnl(target: string, kind: "TP" | "SL") {
    if (!facts || target === "") return null;

    const exitPrice = Number(target);

    if (!Number.isFinite(exitPrice) || exitPrice <= 0) {
      return null;
    }

    const favorable = side === "LONG"
      ? exitPrice > facts.entryPrice
      : exitPrice < facts.entryPrice;

    if (
      exitPrice === facts.entryPrice ||
      (kind === "TP" && !favorable) ||
      (kind === "SL" && favorable)
    ) {
      return null;
    }

    return calculateGlobalFuturesExit({
      side,
      quantity: facts.quantity,
      entryPrice: facts.entryPrice,
      exitPrice,
      allocatedMargin: facts.allocatedMargin,
      entryFee: facts.entryFee,
      exitFeeRate: facts.exitFeeRate,
    })?.netPnl ?? null;
  }

  const tpPnl = targetPnl(takeProfit, "TP");
  const slPnl = targetPnl(stopLoss, "SL");

  const connected = liveStatus === "live" &&
    quoteCheck?.ok && !marketError;

  const field = "h-9 w-full min-w-0 rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-2 text-center text-base text-white focus:border-cyan-500 focus:outline-none xl:rounded-lg xl:text-sm";

  return (
    <div
      id="mobile-order-entry"
      className="min-h-0 rounded-none border-0 bg-[color:var(--tnx-simulator-panel,#111827)] p-4 max-xl:bg-black max-xl:border-0 max-xl:rounded-none max-xl:px-1 max-xl:py-2 xl:rounded-2xl xl:border xl:border-zinc-700 xl:h-fit xl:flex-initial xl:overflow-y-auto education-scrollbar xl:py-3"
    >
      <div className="mb-3 flex items-center gap-2 xl:mb-2.5">
        <button
          onClick={() => setMobileView("TRADE")}
          className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] flex h-10 shrink-0 items-center whitespace-nowrap text-xs font-bold text-cyan-400 transition-all duration-200 hover:text-cyan-300 active:opacity-70 xl:hidden"
        >
          ← Back
        </button>

        <div className="min-w-0 flex-1 text-xs font-black text-white">
          <p>{contract}</p>
          <p>PERP</p>
        </div>

        {(["LONG", "SHORT"] as const).map(value => (
          <button
            key={value}
            onClick={() => {
              setSide(value);
              setMessage("");
            }}
            className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg border px-3 py-1.5 text-xs font-black xl:h-9 xl:py-0 xl:transition-none ${
              side !== value
                ? "border-zinc-700 text-zinc-400 xl:hover:border-cyan-400 xl:hover:text-cyan-400"
                : value === "LONG"
                ? "border-green-500 bg-green-500/10 text-green-400"
                : "border-red-500 bg-red-500/10 text-red-400"
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {!connected && !marketError && (
        <p className="mb-2 text-[10px] text-amber-400">
          Waiting for market data...
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="mb-1 text-xs font-bold text-zinc-500">
            AMOUNT (USDC)
          </p>
          <input
            value={displayedAmount}
            inputMode="decimal"
            placeholder="0"
            onChange={event => changeAmount(event.target.value)}
            className={field}
          />
        </div>

        <div ref={leverageMenuRef} className="relative min-w-0">
          <p className="mb-1 text-xs font-bold text-zinc-500">
            LEVERAGE
          </p>

          <button
            type="button"
            disabled={!market?.maxLeverage}
            aria-expanded={showLeverageMenu}
            onClick={() => setShowLeverageMenu(value => !value)}
            className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-2 font-bold text-cyan-400 hover:border-cyan-500 disabled:opacity-50 xl:rounded-lg xl:text-sm xl:enabled:hover:border-cyan-400 xl:enabled:cursor-pointer"
          >
            <span>{selectedLeverage}x</span>
            <span className="text-[10px]">
              {showLeverageMenu ? "▲" : "▼"}
            </span>
          </button>

          {showLeverageMenu && (
            <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-48 overflow-y-auto overscroll-contain rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-raised,#0f172a)] max-xl:bg-zinc-900/80 p-1 shadow-xl education-scrollbar">
              {Array.from(
                { length: maxLeverage },
                (_, index) => index + 1
              ).map(value => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selectedLeverage === value}
                  onClick={() => {
                    setLeverage(value);
                    setShowLeverageMenu(false);
                    setMessage("");
                  }}
                  className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] block w-full rounded-lg py-2 text-center text-sm font-bold ${
                    selectedLeverage === value
                      ? "bg-cyan-500/10 text-cyan-400"
                      : "text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {value}x
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3">
        <p className="mb-1 text-xs font-bold text-zinc-500">
          ORDER TYPE
        </p>

        <div className="flex items-center gap-2">
          <div className="inline-flex shrink-0 overflow-hidden rounded-xl border border-zinc-700 xl:h-9 xl:rounded-lg">
            {(["MARKET", "LIMIT"] as const).map(value => (
              <button
                key={value}
                onClick={() => {
                  setOrderType(value);
                  setMessage("");
                }}
                className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] px-2.5 py-2 text-xs font-bold xl:py-0 xl:hover:text-cyan-400 xl:transition-none ${
                  orderType === value
                    ? value === "LIMIT"
                      ? "bg-orange-500/10 text-orange-400"
                      : "bg-cyan-500/10 text-cyan-400"
                    : "bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 text-zinc-400"
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          {orderType === "LIMIT" && (
            <input
              value={limitPrice}
              inputMode="decimal"
              placeholder="Limit price"
              onChange={event => {
                setLimitPrice(event.target.value);
                setMessage("");
              }}
              className={`${field} flex-1 text-xs xl:text-xs`}
            />
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5 xl:mt-2.5">
        {[100, 500, 1000].map(value => (
          <button
            key={value}
            onClick={() => changeAmount(String(value))}
            className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 py-2 text-xs font-bold text-white hover:border-cyan-500 xl:h-8 xl:py-0 xl:hover:border-cyan-400 xl:hover:text-cyan-400 xl:transition-none"
          >
            ${value}
          </button>
        ))}

        <button
          disabled={!draft}
          onClick={selectMax}
          className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg bg-orange-500 max-xl:bg-zinc-900/80 max-xl:border max-xl:border-zinc-700 max-xl:text-cyan-300 max-xl:enabled:hover:border-cyan-400 max-xl:enabled:hover:bg-zinc-900 py-2 text-xs font-black text-white disabled:opacity-40 xl:h-8 xl:border xl:py-0 xl:transition-none ${maxSelected ? "xl:border-cyan-400/40 xl:bg-cyan-500/10 xl:text-cyan-400" : "xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:text-cyan-300 xl:enabled:hover:border-cyan-400 xl:enabled:hover:text-cyan-400"}`}
        >
          MAX
        </button>
      </div>

      {orderType === "LIMIT" && (
        <div className="mt-3 grid grid-cols-3 gap-2 xl:mt-2">
          {[
            { label: "BID", value: market?.bid },
            { label: "MID", value: midLimitPrice },
            { label: "ASK", value: market?.ask },
          ].map(shortcut => (
            <button
              key={shortcut.label}
              type="button"
              disabled={!quoteCheck?.ok || shortcut.value == null}
              onClick={() => selectLimitShortcut(shortcut.value)}
              className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 py-2 text-xs font-black text-cyan-400 transition-all hover:border-cyan-500 disabled:opacity-40 xl:h-8 xl:py-0 xl:rounded-md xl:transition-none xl:enabled:cursor-pointer xl:enabled:border-cyan-400/50 xl:enabled:text-cyan-300 xl:enabled:hover:border-cyan-400 xl:enabled:hover:text-cyan-400 xl:disabled:cursor-not-allowed xl:disabled:opacity-100 xl:disabled:text-zinc-500"
            >
              {shortcut.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 grid grid-cols-3 gap-2">
        {[
          { label: "Best Bid", value: market?.bid, color: "text-green-400", shortcut: true },
          {
            label: orderType === "LIMIT" ? "Mid" : "Mark",
            value: orderType === "LIMIT"
              ? midLimitPrice
              : market?.markPrice,
            color: "text-white",
            shortcut: orderType === "LIMIT",
          },
          { label: "Best Ask", value: market?.ask, color: "text-red-400", shortcut: true },
        ].map(quote => (
          <button
            key={quote.label}
            disabled={
              !quote.shortcut ||
              orderType !== "LIMIT" ||
              !quoteCheck?.ok ||
              quote.value == null
            }
            onClick={() => selectLimitShortcut(quote.value)}
            className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] min-w-0 rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-1 py-2 text-center xl:enabled:cursor-pointer xl:enabled:hover:border-cyan-400 xl:transition-none"
          >
            <p className="text-[10px] text-zinc-400">
              {quote.label}
            </p>
            <p className={`mt-1 break-words text-[11px] font-bold ${quote.color}`}>
              {price(quote.value)}
            </p>
          </button>
        ))}
      </div>



      <button
        disabled={
          process.env.NODE_ENV !== "development" ||
          !facts
        }
        onClick={() => {
          if (!facts) return;

          const result = onOpenMarketOrder({
            symbol,
            side,
            leverage: selectedLeverage,
            marginBudget: amount === "" ? "" : Number(amount),
            useMax: maxSelected,
            limitPrice: orderType === "LIMIT"
              ? Number(limitPrice)
              : undefined,
            takeProfit: takeProfit === "" ? null : Number(takeProfit),
            stopLoss: stopLoss === "" ? null : Number(stopLoss),
          });

          if (!result.ok) {
            setMessage(result.error);
            return;
          }

          setAmount("");
          setMaxSelected(false);
          setTakeProfit("");
          setStopLoss("");
          setLimitPrice("");

          setMessage(
            orderType === "LIMIT"
              ? `${symbol} ${side} limit order submitted.`
              : `${symbol} ${side} position opened.`
          );
        }}
        className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] mt-3 w-full rounded-xl py-3 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50 xl:mt-2.5 xl:h-9 xl:rounded-lg xl:py-0 xl:transition-none ${
          side === "LONG"
            ? "bg-green-600 text-black"
            : "bg-red-600 text-white"
        }`}
      >
        {orderType === "LIMIT" ? "Place" : "Open"}{" "}
        {side === "LONG" ? "Long" : "Short"}
        {orderType === "LIMIT" ? " Limit" : ""}
      </button>

      <div className="mt-3 grid grid-cols-2 gap-2 xl:mt-2.5">
        {[
          { label: "Take Profit", value: takeProfit, change: setTakeProfit, pnl: tpPnl },
          { label: "Stop Loss", value: stopLoss, change: setStopLoss, pnl: slPnl },
        ].map(target => (
          <div key={target.label}>
            <input
              value={target.value}
              inputMode="decimal"
              placeholder={target.label}
              onChange={event => { target.change(event.target.value); setMessage(""); }}
              className={field}
            />

            {target.pnl !== null ? (
              <p className={`mt-1 text-center text-[10px] font-bold ${
                target.pnl >= 0 ? "text-green-400" : "text-red-400"
              }`}>
                Net P/L {money(target.pnl)}
              </p>
            ) : facts && target.value !== "" ? (
              <p className="mt-1 text-center text-[10px] text-amber-400">
                Invalid target
              </p>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-3 divide-y divide-zinc-700 rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-3 max-xl:rounded-xl max-xl:border max-xl:border-zinc-700 max-xl:divide-white/10 max-xl:px-3 xl:mt-2.5 xl:divide-white/10 xl:rounded-none xl:border-x-0 xl:border-b-0 xl:border-t xl:border-white/10 xl:bg-transparent xl:px-0">

        <details className="py-3 xl:py-2">
          <summary className="cursor-pointer text-xs text-zinc-400 xl:hover:text-cyan-400">
            Order details
          </summary>

          <div className="mt-3 space-y-2">
            <Row label="Estimated entry" value={price(facts?.entryPrice)} />

            <Row
              label="Quantity"
              value={facts
                ? `${format(facts.quantity, 12)} ${contract}`
                : "—"}
            />

            <Row
              label="Notional value"
              value={money(facts?.notionalValue)}
              color="text-cyan-400"
            />

            <Row
              label="Margin required"
              value={money(facts?.allocatedMargin)}
              color="text-orange-400"
            />

            <Row
              label="Estimated fee"
              value={format(facts?.entryFee, 6, 2)}
            />

            <p className="text-[10px] leading-4 text-zinc-500">
              Local practice execution. Pending orders recheck available cash at fill.
              Funding and liquidation commissions are excluded.
            </p>
          </div>
        </details>

        <details className="py-3 xl:py-2">
          <summary className="cursor-pointer text-xs text-zinc-400 xl:hover:text-cyan-400">
            Total required
            <span className="float-right font-bold text-cyan-400">
              {money(facts?.totalRequired)}
            </span>
          </summary>

          <div className="mt-3 space-y-2">
            <Row label="Break-even" value={price(facts?.breakEvenPrice)} />

            <Row
              label="Est. liquidation"
              value={price(facts?.liquidationEstimate)}
              color="text-red-400"
            />
          </div>
        </details>

        <details className="py-3 xl:py-2">
          <summary className="cursor-pointer text-xs text-zinc-400 xl:hover:text-cyan-400">
            Position details
          </summary>

          <div className="mt-3 space-y-2">
            <Row
              label="Max leverage for size"
              value={facts ? `${format(facts.maxLeverage, 2)}x` : "—"}
            />

            <Row
              label="Initial margin rate"
              value={facts
                ? `${format(facts.initialMarginRate * 100, 4)}%`
                : "—"}
            />

            <Row
              label="Maintenance rate"
              value={facts
                ? `${format(facts.maintenanceMarginRate * 100, 4)}%`
                : "—"}
            />

            <Row
              label="Fee type"
              value={facts
                ? `${facts.liquidityRole} (${format(facts.entryFeeRate * 100, 4)}%)`
                : "—"}
            />

            <Row
              label="8h funding"
              value={market?.funding8h != null
                ? `${format(market.funding8h * 100, 6)}%`
                : "—"}
            />
          </div>
        </details>

      </div>

      <div className="mt-3 flex justify-center xl:mt-2.5">
        <button
          type="button"
          onClick={onResetAccount}
          className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-xl border border-zinc-700 bg-zinc-800 px-5 py-2 text-sm font-bold text-zinc-300 transition-all hover:border-red-500 hover:text-red-400 xl:h-8 xl:w-full xl:rounded-lg xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:px-2 xl:py-0 xl:text-xs xl:text-zinc-400 xl:transition-none max-xl:w-full max-xl:h-9 max-xl:rounded-lg max-xl:py-0 max-xl:text-xs max-xl:bg-zinc-900/80"
        >
          Reset Practice Account
        </button>
      </div>

      {(marketError || message || (preview && !preview.ok && preview.error)) && (
        <p className="mt-3 text-center text-xs text-amber-400">
          {marketError || message || (preview && !preview.ok ? preview.error : "")}
        </p>
      )}


    </div>
  );
}
