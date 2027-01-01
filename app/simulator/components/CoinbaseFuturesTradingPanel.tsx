import { useEffect, useState } from "react";

import {
  getCoinbaseFuturesEntryEconomics,
  calculateCoinbaseFuturesExitEconomics,
} from "../data/coinbaseFuturesEconomics";
import {
  buildCoinbaseFuturesPosition,
  getCoinbaseFuturesLiveMarginDetails,
  getCoinbaseFuturesMarginSession,
  type CoinbaseFuturesMarginRates,
  getCoinbaseFuturesPriceFormat,
} from "../data/coinbaseFutures";
type CoinbaseFuturesTradingPanelProps = {
  mobileView: "WATCHLIST" | "TRADE" | "ORDER";
  setMobileView: (view: "WATCHLIST" | "TRADE" | "ORDER") => void;
  selectedCoin: string;
  currentPrice?: number;
  tradeAmount: number | "";
  setTradeAmount: (value: number | "") => void;
  marginRates: CoinbaseFuturesMarginRates | null;
  orderType: "MARKET" | "LIMIT";
  setOrderType: (value: "MARKET" | "LIMIT") => void;
  limitPrice: number | "";
  setLimitPrice: (value: number | "") => void;
takeProfit: number | "";
setTakeProfit: (value: number | "") => void;
stopLoss: number | "";
setStopLoss: (value: number | "") => void;
  balance: number;
  bestBid: number | null;
  bestAsk: number | null;
  mid: number | null;
  message: string;
  clearMessage: () => void;
  openFuturesPosition: (side: "LONG" | "SHORT") => void;
resetAccount: () => void;
};

export default function CoinbaseFuturesTradingPanel({
  mobileView,
  setMobileView,
  selectedCoin,
  currentPrice,
  tradeAmount,
  setTradeAmount,
  marginRates,
  orderType,
  setOrderType,
  limitPrice,
  setLimitPrice,
  takeProfit,
  setTakeProfit,
  stopLoss,
  setStopLoss,
  balance,
  bestBid,
  bestAsk,
  mid,
message,
clearMessage,
openFuturesPosition,
resetAccount,
}: CoinbaseFuturesTradingPanelProps) {

const [selectedSide, setSelectedSide] =
  useState<"LONG" | "SHORT">("LONG");

const [takeProfitInput, setTakeProfitInput] = useState("");
const [stopLossInput, setStopLossInput] = useState("");

useEffect(() => {
  setTakeProfitInput("");
  setStopLossInput("");
  setTakeProfit("");
  setStopLoss("");
}, [selectedCoin, setTakeProfit, setStopLoss]);

const symbol = selectedCoin as Parameters<typeof buildCoinbaseFuturesPosition>[0];

const contracts = Math.max(0, Math.floor(Number(tradeAmount) || 0));

const orderPrice =
  orderType === "LIMIT"
    ? limitPrice !== ""
      ? Number(limitPrice)
      : null
    : selectedSide === "LONG"
      ? bestAsk ?? currentPrice
      : bestBid ?? currentPrice;

const position =
  orderPrice != null &&
  Number.isFinite(orderPrice) &&
  orderPrice > 0 &&
  contracts >= 1
    ? buildCoinbaseFuturesPosition(symbol, contracts, orderPrice)
    : null;

const quantity = position?.quantity ?? 0;

const entryEconomics =
  position && orderPrice != null
    ? getCoinbaseFuturesEntryEconomics({
        side: selectedSide,
        entryPrice: orderPrice,
        quantity,
      })
    : null;

const notional = entryEconomics?.notional ?? 0;

const marginDetails = getCoinbaseFuturesLiveMarginDetails(
  marginRates,
  selectedSide,
  notional
);

const marginSession =
  marginDetails?.session ?? getCoinbaseFuturesMarginSession();

const effectiveLeverage = marginDetails?.effectiveLeverage ?? null;
const marginRequired = marginDetails?.marginRequired ?? null;
const marginRate = marginDetails?.marginRate ?? null;

const estimatedFee = entryEconomics?.entryFee ?? null;

const totalRequired =
  marginRequired !== null && estimatedFee !== null
    ? marginRequired + estimatedFee
    : null;

const formatFuturesPrice = (price: number | null) => {
  if (price == null || !Number.isFinite(price)) return "—";

  const { precision } =
    getCoinbaseFuturesPriceFormat(symbol);

  return `$${price.toLocaleString(undefined, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  })}`;
};

const estimatePnl = (target: number | "") => {
  if (
    orderPrice == null ||
    !entryEconomics ||
    marginRequired === null ||
    target === ""
  ) {
    return null;
  }

  const economics = calculateCoinbaseFuturesExitEconomics({
    side: selectedSide,
    entryPrice: orderPrice,
    exitPrice: target,
    quantity,
    margin: marginRequired,
    entryFee: entryEconomics.entryFee,
  });

  return economics?.netPnl ?? null;
};

const tpPnl = estimatePnl(takeProfit);
const slPnl = estimatePnl(stopLoss);

  return (
    <div className="rounded-none border-0 bg-[color:var(--tnx-simulator-panel,#111827)] p-4 max-xl:bg-black max-xl:border-0 max-xl:rounded-none max-xl:px-1 max-xl:py-2 xl:rounded-2xl xl:border xl:border-zinc-700 xl:py-3 md:max-h-[calc(100dvh-240px)] md:overflow-y-auto education-scrollbar">
<div className="flex items-center gap-2">
<button
  onClick={() => setMobileView("TRADE")}
  className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] flex h-10 shrink-0 items-center whitespace-nowrap text-xs font-bold text-cyan-400 transition-all duration-200 hover:text-cyan-300 active:opacity-70 xl:hidden"
>
  ← Back
</button>

<span className="ml-auto text-sm font-black text-white xl:ml-0 xl:mr-auto">
  {selectedCoin} PERP
</span>

  <button
    onClick={() => { clearMessage(); setSelectedSide("LONG"); }}
    className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg border px-3 py-1.5 text-xs font-black xl:h-9 xl:py-0 xl:transition-none ${
      selectedSide === "LONG"
        ? "border-green-500 bg-green-500/10 text-green-400"
        : "border-zinc-500 text-zinc-300 hover:border-green-500 hover:text-green-400"
    }`}
  >
    LONG
  </button>

  <button
    onClick={() => { clearMessage(); setSelectedSide("SHORT"); }}
    className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg border px-3 py-1.5 text-xs font-black xl:h-9 xl:py-0 xl:transition-none ${
      selectedSide === "SHORT"
        ? "border-red-500 bg-red-500/10 text-red-400"
        : "border-zinc-500 text-zinc-300 hover:border-red-500 hover:text-red-400"
    }`}
  >
    SHORT
  </button>
</div>

<div className="mt-3 grid grid-cols-2 gap-2 xl:mt-2.5">

<div>
  <p className="mb-1 text-xs font-bold text-zinc-500">CONTRACTS</p>
  <input
    onChangeCapture={clearMessage}
    type="text"
    inputMode="numeric"
    min="0"
    step="1"
    value={tradeAmount}
    onChange={(e) =>
      setTradeAmount(
        e.target.value === ""
          ? ""
          : Math.max(0, Math.floor(Number(e.target.value)))
      )
    }
    placeholder="0"
    className="h-[34px] w-full rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-3 text-center font-bold text-white focus:border-cyan-500 focus:outline-none xl:h-9 xl:rounded-lg xl:text-sm"
  />
</div>

  <div>
    <p className="mb-1 text-xs font-bold text-zinc-500">LEVERAGE</p>
    <div className="flex h-[34px] w-full items-center justify-center rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-3 font-bold text-cyan-400 xl:h-9 xl:rounded-lg xl:text-sm">
      {effectiveLeverage !== null
        ? `${effectiveLeverage.toFixed(2)}x`
        : "—"}
    </div>
  </div>
</div>
   
  <div className="mt-3">
  <p className="mb-1 text-xs font-bold text-zinc-500">ORDER TYPE</p>

  <div className="flex items-center gap-2">
    <div className="inline-flex shrink-0 overflow-hidden rounded-xl border border-zinc-700 xl:h-9 xl:rounded-lg">
      <button
        onClick={() => { clearMessage(); setOrderType("MARKET"); }}
        className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] border-r border-zinc-700 px-2.5 py-2 text-xs font-bold xl:py-0 xl:hover:text-cyan-400 xl:transition-none ${
          orderType === "MARKET"
            ? "bg-cyan-500/10 text-cyan-400"
            : "bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 text-zinc-400"
        }`}
      >
        MARKET
      </button>

      <button
        onClick={() => { clearMessage(); setOrderType("LIMIT"); }}
        className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] px-2.5 py-2 text-xs font-bold xl:py-0 xl:hover:text-cyan-400 xl:transition-none ${
          orderType === "LIMIT"
            ? "bg-orange-500/10 text-orange-400"
            : "bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 text-zinc-400"
        }`}
      >
        LIMIT
      </button>
    </div>

    {orderType === "LIMIT" && (
      <input
        onChangeCapture={clearMessage}
        type="text"
inputMode="decimal"
        value={limitPrice}
        placeholder="Limit Price"
        onChange={(e) =>
          setLimitPrice(e.target.value === "" ? "" : Number(e.target.value))
        }
        className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-2 py-2 text-center text-xs text-white focus:border-orange-500 focus:outline-none xl:h-9 xl:rounded-lg xl:py-0"
      />
    )}
  </div>
</div>

{orderType === "LIMIT" && (
  <div className="mt-2">
    <div className="grid grid-cols-3 gap-2">
      {[["BID", bestBid], ["MID", mid], ["ASK", bestAsk]].map(([label, price]) =>
        <button key={String(label)} disabled={price == null} onClick={() => { if (price != null) { clearMessage(); setLimitPrice(Number(price)); } }}
          className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 py-2 text-xs font-bold text-cyan-400 disabled:opacity-40 xl:h-8 xl:py-0 xl:rounded-md xl:transition-none xl:enabled:cursor-pointer xl:enabled:border-cyan-400/50 xl:enabled:text-cyan-300 xl:enabled:hover:border-cyan-400 xl:enabled:hover:text-cyan-400 xl:disabled:cursor-not-allowed xl:disabled:opacity-100 xl:disabled:text-zinc-500">{label}</button>
      )}
    </div>
  </div>
)}   

<div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs xl:mt-2.5">
  {[["Best Bid", bestBid], ["Mid", mid], ["Best Ask", bestAsk]].map(([label, price]) => (
    <div key={String(label)} className="rounded-lg border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 p-2 xl:px-1 xl:py-2">
      <div className="text-zinc-500">{label}</div>
      <div className={`mt-1 font-bold ${label === "Best Bid" ? "text-green-400" : label === "Best Ask" ? "text-red-400" : "text-white"}`}>
  {formatFuturesPrice(price == null ? null : Number(price))}
</div>
    </div>
  ))}
</div>

<button
  disabled={!marginDetails || !position || !entryEconomics}
  onClick={() => openFuturesPosition(selectedSide)}
  className={`max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] mt-3 w-full rounded-xl px-5 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50 xl:mt-2.5 xl:h-9 xl:rounded-lg xl:py-0 xl:transition-none ${
    selectedSide === "LONG"
      ? "bg-green-500 text-black hover:bg-green-400"
      : "bg-red-500 text-white hover:bg-red-400"
  }`}
>
  Open {selectedSide === "LONG" ? "Long" : "Short"}
</button>

<div className="mt-3 grid grid-cols-2 gap-2 xl:mt-2.5">
  <div>
    <input
      onChangeCapture={clearMessage}
      type="text"
      inputMode="decimal"
      value={takeProfitInput}
      placeholder="Take Profit"

      onFocus={() => {
        if (
          takeProfitInput !== "" ||
          orderPrice == null ||
          !Number.isFinite(orderPrice) ||
          orderPrice <= 0
        ) return;

        const price =
          selectedSide === "LONG"
            ? orderPrice * 1.01
            : orderPrice * 0.99;

        const decimals =
          orderPrice < 1 ? 5 :
          orderPrice < 10 ? 4 :
          orderPrice < 100 ? 3 : 2;
        const value = price.toFixed(decimals);
        setTakeProfitInput(value);
        setTakeProfit(Number(value));
      }}

onChange={(e) => {
  const value = e.target.value;
  if (value === "" || /^\d*\.?\d*$/.test(value)) {
    setTakeProfitInput(value);
    if (value === "" || value.endsWith(".")) {
      setTakeProfit("");
    } else {
      const numberValue = Number(value);
      if (Number.isFinite(numberValue)) {
        setTakeProfit(numberValue);
      }
    }
  }
}}
      className="w-full rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-3 py-2.5 text-center text-sm text-white focus:border-green-500 focus:outline-none xl:h-9 xl:rounded-lg xl:px-2 xl:py-0 xl:text-xs"
    />
    {tpPnl != null && (
      <p className={`mt-1 text-center text-xs font-bold ${tpPnl >= 0 ? "text-green-400" : "text-red-400"}`}>
        Est. Net P/L {tpPnl >= 0 ? "+" : ""}${tpPnl.toFixed(2)}
      </p>
    )}
  </div>

  <div>
    <input
      onChangeCapture={clearMessage}
      type="text"
      inputMode="decimal"
      value={stopLossInput}
      placeholder="Stop Loss"

      onFocus={() => {
        if (
          stopLossInput !== "" ||
          orderPrice == null ||
          !Number.isFinite(orderPrice) ||
          orderPrice <= 0
        ) return;

        const price =
          selectedSide === "LONG"
            ? orderPrice * 0.99
            : orderPrice * 1.01;

        const decimals =
          orderPrice < 1 ? 5 :
          orderPrice < 10 ? 4 :
          orderPrice < 100 ? 3 : 2;
        const value = price.toFixed(decimals);
        setStopLossInput(value);
        setStopLoss(Number(value));
      }}

onChange={(e) => {
  const value = e.target.value;
  if (value === "" || /^\d*\.?\d*$/.test(value)) {
    setStopLossInput(value);
    if (value === "" || value.endsWith(".")) {
      setStopLoss("");
    } else {
      const numberValue = Number(value);
      if (Number.isFinite(numberValue)) {
        setStopLoss(numberValue);
      }
    }
  }
}}
      className="w-full rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-3 py-2.5 text-center text-sm text-white focus:border-red-500 focus:outline-none xl:h-9 xl:rounded-lg xl:px-2 xl:py-0 xl:text-xs"
    />
    {slPnl != null && (
      <p className={`mt-1 text-center text-xs font-bold ${slPnl >= 0 ? "text-green-400" : "text-red-400"}`}>
        Est. Net P/L {slPnl >= 0 ? "+" : ""}${slPnl.toFixed(2)}
      </p>
    )}
  </div>
</div>

<div className="mt-3 divide-y divide-zinc-700 rounded-xl border border-zinc-700 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 px-3 max-xl:rounded-xl max-xl:border max-xl:border-zinc-700 max-xl:divide-white/10 max-xl:px-3 xl:mt-2.5 xl:divide-white/10 xl:rounded-none xl:border-x-0 xl:border-b-0 xl:border-t xl:border-white/10 xl:bg-transparent xl:px-0">

  <details className="py-3 xl:py-2">
    <summary className="cursor-pointer text-xs text-zinc-400 xl:hover:text-cyan-400">
      Order details
    </summary>

    <div className="mt-3 space-y-2 text-xs">
      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Notional value</span>
        <span className="font-bold text-cyan-400">
          ${notional.toFixed(2)}
        </span>
      </div>

      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Margin required</span>
        <span className="font-bold text-orange-400">
          {marginRequired !== null ? `$${marginRequired.toFixed(2)}` : "—"}
        </span>
      </div>

      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Estimated entry fee</span>
        <span className="font-bold text-white">
          {estimatedFee !== null ? `$${estimatedFee.toFixed(2)}` : "—"}
        </span>
      </div>
    </div>
  </details>

  <div className="flex items-center justify-between gap-2 py-3 text-xs xl:py-2">
    <span className="text-zinc-400">Total required</span>
    <span className="font-bold text-cyan-400">
      {totalRequired !== null ? `$${totalRequired.toFixed(2)}` : "—"}
    </span>
  </div>

  <details className="py-3 xl:py-2">
    <summary className="cursor-pointer text-xs text-zinc-400 xl:hover:text-cyan-400">
      Position details
    </summary>

    <div className="mt-3 space-y-2 text-xs">
      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Margin session</span>
        <span className="font-bold text-cyan-400">
          {marginSession === "INTRADAY" ? "Intraday" : "Overnight"}
        </span>
      </div>

      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Effective leverage</span>
        <span className="font-bold text-white">
          {effectiveLeverage !== null ? `${effectiveLeverage.toFixed(2)}x` : "—"}
        </span>
      </div>

      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Initial margin rate</span>
        <span className="font-bold text-white">
          {marginRate !== null ? `${(marginRate * 100).toFixed(2)}%` : "—"}
        </span>
      </div>

      <div className="flex justify-between gap-2">
        <span className="text-zinc-400">Est. break-even price</span>
        <span className="font-bold text-white">
          {formatFuturesPrice(entryEconomics?.breakEvenPrice ?? null)}
        </span>
      </div>
    </div>
  </details>

</div>

<button
  onClick={resetAccount}
  className="max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] mt-3 w-full rounded-xl border border-zinc-600 bg-zinc-800 px-4 py-2.5 text-sm font-bold text-white transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-400 xl:mt-2.5 xl:h-8 xl:rounded-lg xl:border-zinc-700 xl:bg-[color:var(--tnx-simulator-control,#111827)] xl:px-2 xl:py-0 xl:text-xs xl:text-zinc-400 xl:transition-none xl:hover:bg-[color:var(--tnx-simulator-control,#111827)] max-xl:w-full max-xl:h-9 max-xl:rounded-lg max-xl:py-0 max-xl:text-xs max-xl:bg-zinc-900/80"
>
  Reset Practice Account
</button>

{message && (
        <p className="mt-3 text-center text-xs text-amber-400">
          {message}
        </p>
      )}





    </div>
  );
}