import { useEffect, useState } from "react";
import { getStockMarketFillPrice } from "../data/stockLimitOrders";
import {
  buildStockRiskSettings,
  type StockRiskSettings,
} from "../data/stockExecution";
import {
  isStockQuoteLive,
  type StockQuote,
} from "../hooks/useStockMarket";

function formatQuotePrice(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";

  return `$${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}`;
}

type StockTradingPanelProps = {
  setMobileView: (view: "WATCHLIST" | "TRADE" | "ORDER") => void;
  tourStep: number | null;

  tradeAmount: number | "";
  setTradeAmount: (value: number | "") => void;

  takeProfit: number | "";
  setTakeProfit: (value: number | "") => void;

  stopLoss: number | "";
  setStopLoss: (value: number | "") => void;

  orderType: "MARKET" | "LIMIT";
  setOrderType: (value: "MARKET" | "LIMIT") => void;

  limitPrice: number | "";
  setLimitPrice: (value: number | "") => void;

  selectedCoin: string;
  currentPrice?: number;
  quote?: StockQuote;
  marketOpen: boolean;
  marketStatusKnown: boolean;
  ownedShares: number;
  availableShares: number;
  onPlaceLimitOrder: (
    side: "BUY" | "SELL",
    limitPrice: number | ""
  ) => void;
  averageEntryPrice?: number;
  positionRisk?: StockRiskSettings;

  balance: number;
  message: string;

  buyCoin: () => void;
  sellCoin: () => void;

  setShowResetModal: (value: boolean) => void;
};

export default function StockTradingPanel({
  setMobileView,
  tourStep,
  tradeAmount,
  setTradeAmount,
  takeProfit,
  setTakeProfit,
  stopLoss,
  setStopLoss,
  orderType,
  setOrderType,
  limitPrice,
  setLimitPrice,
  selectedCoin,
  currentPrice,
  quote,
  marketOpen,
  marketStatusKnown,
  ownedShares,
  availableShares,
  onPlaceLimitOrder,
  averageEntryPrice,
  positionRisk,
  balance,
  message,
  buyCoin,
  sellCoin,
  setShowResetModal,
}: StockTradingPanelProps) {
  const [quoteNow, setQuoteNow] = useState(0);

  const [selectedSide, setSelectedSide] =
    useState<"BUY" | "SELL">("BUY");

  useEffect(() => {
    const refresh = () => setQuoteNow(Date.now());

    refresh();

    const timer = window.setInterval(refresh, 3000);

    return () => window.clearInterval(timer);
  }, []);

  const quoteAge = quote
    ? quoteNow - Date.parse(quote.timestamp)
    : Infinity;

  const quoteLive = isStockQuoteLive(
    quote,
    marketOpen,
    quoteNow
  );

  const quoteStatus = !marketStatusKnown
    ? "Status unavailable"
    : !marketOpen
    ? "Market closed"
    : !quote
    ? "Unavailable"
    : quoteLive
    ? "Live"
    : quote.delivery === "SNAPSHOT" &&
      quoteAge >= -2000 &&
      quoteAge <= 15000
    ? "Snapshot"
    : "Stale";

  const quoteLevels = [
    {
      label: "Best Bid",
      price: quote?.bestBid,
      size: quote?.bidSizeLots,
      color: "text-green-400",
    },
    {
      label: "Mid",
      price: quote?.mid,
      size: null,
      color: "text-white",
    },
    {
      label: "Best Ask",
      price: quote?.bestAsk,
      size: quote?.askSizeLots,
      color: "text-red-400",
    },
  ];
  const shares = Number(tradeAmount);

  const validQuantity =
    Number.isSafeInteger(shares) && shares > 0;

  const validMarketPrice =
    typeof currentPrice === "number" &&
    Number.isFinite(currentPrice) &&
    currentPrice > 0;

  const orderPrice =
    orderType === "LIMIT"
      ? limitPrice !== "" &&
        Number.isFinite(limitPrice) &&
        limitPrice > 0
        ? limitPrice
        : null
      : getStockMarketFillPrice(
          quote,
          selectedSide,
          marketOpen
        );

  const orderValue =
    validQuantity && orderPrice !== null
      ? shares * orderPrice
      : null;

  const positionValue =
    ownedShares > 0 && validMarketPrice
      ? ownedShares * currentPrice!
      : null;

  const unrealizedPnl =
    ownedShares > 0 &&
    validMarketPrice &&
    averageEntryPrice != null &&
    averageEntryPrice > 0
      ? (currentPrice! - averageEntryPrice) * ownedShares
      : null;

  const unsupportedReason =
    selectedSide === "BUY" &&
    orderPrice !== null &&
    !buildStockRiskSettings(
      takeProfit,
      stopLoss,
      orderPrice
    )
      ? "Take profit must be above entry and stop loss below entry."
      : null;

  const canSubmit =
    marketOpen &&
    orderPrice !== null &&
    validQuantity &&
    !unsupportedReason &&
    orderValue !== null &&
    Number.isFinite(orderValue) &&
    orderValue > 0 &&
    (
      selectedSide === "BUY"
        ? orderValue <= balance
        : shares <= availableShares && availableShares > 0
    );

  function selectSide(side: "BUY" | "SELL") {
    if (side === selectedSide) return;

    setSelectedSide(side);
    setTakeProfit("");
    setStopLoss("");

    setTradeAmount(
      side === "SELL" && availableShares > 0
        ? availableShares
        : ""
    );
  }

  function formatMoney(value: number | null) {
    return value !== null && Number.isFinite(value)
      ? `$${value.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : "—";
  }

  return (
    <div
      id="mobile-order-entry"
      className={`rounded-2xl border border-zinc-700 bg-[#111827] p-4 xl:max-h-[calc(100dvh-240px)] xl:overflow-y-auto education-scrollbar ${
        tourStep === 3
          ? "relative z-50 ring-4 ring-cyan-400"
          : ""
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          onClick={() => setMobileView("TRADE")}
          className="shrink-0 rounded-lg border border-cyan-500 px-2 py-1.5 text-xs font-black text-cyan-400 xl:hidden"
        >
          ← Back
        </button>

        <span className="mr-auto text-sm font-black text-white">
          {selectedCoin}
        </span>

        <button
          onClick={() => selectSide("BUY")}
          className={`rounded-lg border px-3 py-1.5 text-xs font-black ${
            selectedSide === "BUY"
              ? "border-green-500 bg-green-500/10 text-green-400"
              : "border-zinc-500 text-zinc-300 hover:border-green-500 hover:text-green-400"
          }`}
        >
          BUY
        </button>

        <button
          onClick={() => selectSide("SELL")}
          className={`rounded-lg border px-3 py-1.5 text-xs font-black ${
            selectedSide === "SELL"
              ? "border-red-500 bg-red-500/10 text-red-400"
              : "border-zinc-500 text-zinc-300 hover:border-red-500 hover:text-red-400"
          }`}
        >
          SELL
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <p className="mb-1 text-xs font-bold text-zinc-500">
            SHARES
          </p>

          <input
            type="text"
            inputMode="numeric"
            value={tradeAmount}
            placeholder="0"
            onChange={(e) => {
              const value = e.target.value;

              if (value === "") {
                setTradeAmount("");
              } else if (/^\d+$/.test(value)) {
                const quantity = Number(value);

                if (Number.isSafeInteger(quantity)) {
                  setTradeAmount(quantity);
                }
              }
            }}
            className="h-[34px] w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 text-center font-bold text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <p className="mb-1 text-xs font-bold text-zinc-500">
            OWNED
          </p>

          <div className="flex h-[34px] w-full items-center justify-center rounded-xl border border-zinc-700 bg-[#0f172a] px-3 font-bold text-cyan-400">
            {ownedShares.toLocaleString()}
          </div>

          {availableShares < ownedShares && (
            <p className="mt-1 text-center text-[10px] text-zinc-400">
              {availableShares} available
            </p>
          )}
        </div>
      </div>

      <div className="mt-3">
        <p className="mb-1 text-xs font-bold text-zinc-500">
          ORDER TYPE
        </p>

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
                setLimitPrice(
                  e.target.value === ""
                    ? ""
                    : Number(e.target.value)
                )
              }
              className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[#0f172a] px-2 py-2 text-center text-xs text-white focus:border-orange-500 focus:outline-none"
            />
          )}
        </div>
      </div>

      {orderType === "LIMIT" && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {[
            { label: "BID", price: quote?.bestBid },
            { label: "MID", price: quote?.mid },
            { label: "ASK", price: quote?.bestAsk },
          ].map(({ label, price }) => (
            <button
              key={label}
              disabled={!quoteLive || price == null}
              onClick={() => {
                if (quoteLive && price != null) {
                  setLimitPrice(price);
                }
              }}
              className="rounded-lg border border-zinc-700 bg-[#0f172a] py-2 text-xs font-bold text-cyan-400 disabled:opacity-40"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        {quoteLevels.map((level) => (
          <div
            key={level.label}
            className="rounded-lg border border-zinc-700 bg-[#0f172a] p-2"
          >
            <div className="text-zinc-500">
              {level.label}
            </div>

            <div className={`mt-1 font-bold ${level.color}`}>
              {formatQuotePrice(level.price)}
            </div>

            {level.label !== "Mid" && (
              <div className="mt-1 text-[10px] text-zinc-500">
                {level.size != null
                  ? `${level.size.toLocaleString()} lots`
                  : "—"}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px]">
        <span className="text-zinc-500">
          IEX L1 · Spread {formatQuotePrice(quote?.spread)}
        </span>

        <span className={
          quoteLive ? "text-green-400" : "text-zinc-400"
        }>
          {quoteStatus}
        </span>
      </div>

      <button
        disabled={!canSubmit}
        onClick={() => {
          if (!canSubmit) return;

          if (orderType === "LIMIT") {
            onPlaceLimitOrder(selectedSide, limitPrice);
          } else if (selectedSide === "BUY") {
            buyCoin();
          } else {
            sellCoin();
          }
        }}
        className={`mt-3 w-full rounded-xl px-5 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50 ${
          selectedSide === "BUY"
            ? "bg-green-500 text-black hover:bg-green-400"
            : "bg-red-500 text-white hover:bg-red-400"
        }`}
      >
        {orderType === "LIMIT"
          ? selectedSide === "BUY"
            ? "Place Buy Limit"
            : "Place Sell Limit"
          : selectedSide === "BUY"
            ? "Buy Shares"
            : "Sell Shares"}
      </button>

      {selectedSide === "BUY" && (
      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          type="text"
          inputMode="decimal"
          placeholder="Take Profit"
          value={takeProfit}
          onChange={(e) =>
            setTakeProfit(
              e.target.value === ""
                ? ""
                : Number(e.target.value)
            )
          }
          className="w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-2.5 text-center text-sm text-white focus:border-green-500 focus:outline-none"
        />

        <input
          type="text"
          inputMode="decimal"
          placeholder="Stop Loss"
          value={stopLoss}
          onChange={(e) =>
            setStopLoss(
              e.target.value === ""
                ? ""
                : Number(e.target.value)
            )
          }
          className="w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-2.5 text-center text-sm text-white focus:border-red-500 focus:outline-none"
        />
      </div>

      )}

      <div className="mt-3 divide-y divide-zinc-700 rounded-xl border border-zinc-700 bg-[#0f172a] px-3">
        <details className="py-3">
          <summary className="cursor-pointer text-xs text-zinc-400">
            Order details
          </summary>

          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">
                Estimated price
              </span>

              <span className="font-bold text-white">
                {formatQuotePrice(orderPrice)}
              </span>
            </div>

            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">
                Estimated fee
              </span>

              <span className="font-bold text-white">
                $0.00
              </span>
            </div>
          </div>
        </details>

        <div className="flex items-center justify-between gap-2 py-3 text-xs">
          <span className="text-zinc-400">
            {selectedSide === "BUY"
              ? "Total required"
              : "Estimated proceeds"}
          </span>

          <span className="font-bold text-cyan-400">
            {formatMoney(orderValue)}
          </span>
        </div>

        <details className="py-3">
          <summary className="cursor-pointer text-xs text-zinc-400">
            Position details
          </summary>

          {ownedShares > 0 ? (
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">Take Profit</span>
                <span className="font-bold text-green-400">
                  {formatQuotePrice(positionRisk?.takeProfit)}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">Stop Loss</span>
                <span className="font-bold text-red-400">
                  {formatQuotePrice(positionRisk?.stopLoss)}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">
                  Average entry
                </span>

                <span className="font-bold text-white">
                  {formatQuotePrice(averageEntryPrice)}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">
                  Market value
                </span>

                <span className="font-bold text-white">
                  {formatMoney(positionValue)}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">
                  Unrealized P/L
                </span>

                <span className={`font-bold ${
                  unrealizedPnl === null
                    ? "text-zinc-400"
                    : unrealizedPnl >= 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {formatMoney(unrealizedPnl)}
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-zinc-500">
              No open position.
            </p>
          )}
        </details>
      </div>

      <button
        onClick={() => setShowResetModal(true)}
        className="mt-3 w-full rounded-xl border border-zinc-600 bg-zinc-800 px-4 py-2.5 text-sm font-bold text-white transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-400"
      >
        Reset Practice Account
      </button>

      {(unsupportedReason || message) && (
        <p className="mt-3 text-center text-xs text-amber-400">
          {unsupportedReason || message}
        </p>
      )}
    </div>
  );
}
