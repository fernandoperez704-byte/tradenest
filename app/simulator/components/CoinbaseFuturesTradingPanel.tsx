import { useEffect, useState } from "react";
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

const notional = position?.positionSize ?? 0;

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

const estimatedFee = notional * 0.001;
const totalRequired =
  marginRequired !== null
    ? marginRequired + estimatedFee
    : null;

const quantity = position?.quantity ?? 0;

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
  if (!currentPrice || target === "" || quantity <= 0) return null;
  const targetPrice = Number(target);
  if (!Number.isFinite(targetPrice)) return null;
  const direction = selectedSide === "LONG" ? 1 : -1;
  return (targetPrice - currentPrice) * quantity * direction;
};

const tpPnl = estimatePnl(
  takeProfitInput === "" ? "" : Number(takeProfitInput)
);
const slPnl = estimatePnl(
  stopLossInput === "" ? "" : Number(stopLossInput)
);

  return (
    <div className="rounded-2xl border border-zinc-700 bg-[#111827] p-4 md:max-h-[calc(100dvh-240px)] md:overflow-y-auto education-scrollbar">
<div className="flex items-center gap-2">
<button
  onClick={() => setMobileView("TRADE")}
  className="shrink-0 rounded-lg border border-cyan-500 px-2 py-1.5 text-xs font-black text-cyan-400 md:hidden"
>
  ← Back
</button>

<span className="ml-auto text-sm font-black text-white">
  {selectedCoin} PERP
</span>

  <button
    onClick={() => setSelectedSide("LONG")}
    className={`rounded-lg border px-3 py-1.5 text-xs font-black ${
      selectedSide === "LONG"
        ? "border-green-500 bg-green-500/10 text-green-400"
        : "border-zinc-500 text-zinc-300 hover:border-green-500 hover:text-green-400"
    }`}
  >
    LONG
  </button>

  <button
    onClick={() => setSelectedSide("SHORT")}
    className={`rounded-lg border px-3 py-1.5 text-xs font-black ${
      selectedSide === "SHORT"
        ? "border-red-500 bg-red-500/10 text-red-400"
        : "border-zinc-500 text-zinc-300 hover:border-red-500 hover:text-red-400"
    }`}
  >
    SHORT
  </button>
</div>

<div className="mt-3 grid grid-cols-2 gap-2">

<div>
  <p className="mb-1 text-xs font-bold text-zinc-500">CONTRACTS</p>
  <input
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
    className="h-[34px] w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 text-center font-bold text-white focus:border-cyan-500 focus:outline-none"
  />
</div>

  <div>
    <p className="mb-1 text-xs font-bold text-zinc-500">LEVERAGE</p>
    <div className="flex h-[34px] w-full items-center justify-center rounded-xl border border-zinc-700 bg-[#0f172a] px-3 font-bold text-cyan-400">
      {effectiveLeverage !== null
        ? `${effectiveLeverage.toFixed(2)}x`
        : "—"}
    </div>
  </div>
</div>
   
  <div className="mt-3">
  <p className="mb-1 text-xs font-bold text-zinc-500">ORDER TYPE</p>

  <div className="flex items-center gap-2">
    <div className="inline-flex shrink-0 overflow-hidden rounded-xl border border-zinc-700">
      <button
        onClick={() => setOrderType("MARKET")}
        className={`border-r border-zinc-700 px-2.5 py-2 text-xs font-bold ${
          orderType === "MARKET"
            ? "bg-cyan-500/10 text-cyan-400"
            : "bg-[#0f172a] text-zinc-400"
        }`}
      >
        MARKET
      </button>

      <button
        onClick={() => setOrderType("LIMIT")}
        className={`px-2.5 py-2 text-xs font-bold ${
          orderType === "LIMIT"
            ? "bg-orange-500/10 text-orange-400"
            : "bg-[#0f172a] text-zinc-400"
        }`}
      >
        LIMIT
      </button>
    </div>

    {orderType === "LIMIT" && (
      <input
        type="text"
inputMode="decimal"
        value={limitPrice}
        placeholder="Limit Price"
        onChange={(e) =>
          setLimitPrice(e.target.value === "" ? "" : Number(e.target.value))
        }
        className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[#0f172a] px-2 py-2 text-center text-xs text-white focus:border-orange-500 focus:outline-none"
      />
    )}
  </div>
</div>

{orderType === "LIMIT" && (
  <div className="mt-2">
    <div className="grid grid-cols-3 gap-2">
      {[["BID", bestBid], ["MID", mid], ["ASK", bestAsk]].map(([label, price]) =>
        <button key={String(label)} disabled={price == null} onClick={() => price != null && setLimitPrice(Number(price))}
          className="rounded-lg border border-zinc-700 bg-[#0f172a] py-2 text-xs font-bold text-cyan-400 disabled:opacity-40">{label}</button>
      )}
    </div>
  </div>
)}   

<div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
  {[["Best Bid", bestBid], ["Mid", mid], ["Best Ask", bestAsk]].map(([label, price]) => (
    <div key={String(label)} className="rounded-lg border border-zinc-700 bg-[#0f172a] p-2">
      <div className="text-zinc-500">{label}</div>
      <div className={`mt-1 font-bold ${label === "Best Bid" ? "text-green-400" : label === "Best Ask" ? "text-red-400" : "text-white"}`}>
  {formatFuturesPrice(price == null ? null : Number(price))}
</div>
    </div>
  ))}
</div>

<div className="mt-3 rounded-xl border border-zinc-700 bg-[#0f172a] p-3 text-sm">
  <div className="flex justify-between">
    <span className="text-zinc-500">Margin Session</span>
    <span className="font-bold text-cyan-400">
      {marginSession === "INTRADAY" ? "Intraday" : "Overnight"}
    </span>
  </div>

  <div className="mt-2 flex justify-between">
    <span className="text-zinc-500">Notional Value</span>
    <span className="font-bold text-cyan-400">
      ${notional.toFixed(2)}
    </span>
  </div>

  <div className="mt-2 flex justify-between">
    <span className="text-zinc-500">Margin Required</span>
    <span className="font-bold text-orange-400">
      {marginRequired !== null ? `$${marginRequired.toFixed(2)}` : "—"}
    </span>
  </div>

  <div className="mt-2 flex justify-between">
    <span className="text-zinc-500">Effective Leverage</span>
    <span className="font-bold text-white">
      {effectiveLeverage !== null ? `${effectiveLeverage.toFixed(2)}x` : "—"}
    </span>
  </div>

  <div className="mt-2 flex justify-between">
    <span className="text-zinc-500">Initial Margin Rate</span>
    <span className="font-bold text-white">
      {marginRate !== null ? `${(marginRate * 100).toFixed(2)}%` : "—"}
    </span>
  </div>

  <div className="mt-2 flex justify-between">
    <span className="text-zinc-500">Estimated Fee</span>
    <span className="font-bold text-white">
      ${estimatedFee.toFixed(2)}
    </span>
  </div>

  <div className="mt-2 flex justify-between border-t border-zinc-700 pt-2">
    <span className="font-bold text-zinc-300">
      Total Required
    </span>
    <span className="font-black text-cyan-400">
      {totalRequired !== null ? `$${totalRequired.toFixed(2)}` : "—"}
    </span>
  </div>
</div>

<div className="mt-3 grid grid-cols-2 gap-2">
  <div>
    <input
      type="text"
      inputMode="decimal"
      value={takeProfitInput}
      placeholder="Take Profit"

      onFocus={() => {
        if (takeProfitInput !== "" || !currentPrice) return;
        const price =
          selectedSide === "LONG"
            ? currentPrice * 1.01
            : currentPrice * 0.99;
        const decimals =
          currentPrice < 1 ? 5 :
          currentPrice < 10 ? 4 :
          currentPrice < 100 ? 3 : 2;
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
      className="w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-2.5 text-center text-sm text-white focus:border-green-500 focus:outline-none"
    />
    {tpPnl != null && (
      <p className={`mt-1 text-center text-xs font-bold ${tpPnl >= 0 ? "text-green-400" : "text-red-400"}`}>
        Est. P/L {tpPnl >= 0 ? "+" : ""}${tpPnl.toFixed(2)}
      </p>
    )}
  </div>

  <div>
    <input
      type="text"
      inputMode="decimal"
      value={stopLossInput}
      placeholder="Stop Loss"

      onFocus={() => {
        if (stopLossInput !== "" || !currentPrice) return;
        const price =
          selectedSide === "LONG"
            ? currentPrice * 0.99
            : currentPrice * 1.01;
        const decimals =
          currentPrice < 1 ? 5 :
          currentPrice < 10 ? 4 :
          currentPrice < 100 ? 3 : 2;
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
      className="w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-2.5 text-center text-sm text-white focus:border-red-500 focus:outline-none"
    />
    {slPnl != null && (
      <p className={`mt-1 text-center text-xs font-bold ${slPnl >= 0 ? "text-green-400" : "text-red-400"}`}>
        Est. P/L {slPnl >= 0 ? "+" : ""}${slPnl.toFixed(2)}
      </p>
    )}
  </div>
</div>

<button
  disabled={!marginDetails || !position}
  onClick={() => openFuturesPosition(selectedSide)}
  className={`mt-3 w-full rounded-xl px-5 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50 ${
    selectedSide === "LONG"
      ? "bg-green-500 text-black hover:bg-green-400"
      : "bg-red-500 text-white hover:bg-red-400"
  }`}
>
  Open {selectedSide === "LONG" ? "Long" : "Short"}
</button>

<button
  onClick={resetAccount}
  className="mt-3 w-full rounded-xl border border-zinc-600 bg-zinc-800 px-4 py-2.5 text-sm font-bold text-white transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-400"
>
  Reset Practice Account
</button>

{message && (
  <p className="mt-3 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-center text-xs font-bold text-cyan-400">
    {message}
  </p>
)}





    </div>
  );
}