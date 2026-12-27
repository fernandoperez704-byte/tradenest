import { buildSpotOrderPreview } from "../data/spotOrderEconomics";

type SpotTradingPanelProps = {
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

  balance: number;
  message: string;
  clearMessage: () => void;

  buyCoin: () => void;
  sellCoin: (sellAll: boolean) => void;

  orderSide: "BUY" | "SELL";
  setOrderSide: (side: "BUY" | "SELL") => void;
  ownedQuantity: number;
  sellAll: boolean;
  setSellAll: (value: boolean) => void;

  setShowResetModal: (value: boolean) => void;
};

export default function SpotTradingPanel({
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
  balance,
  message,
  clearMessage,
  buyCoin,
  sellCoin,
  orderSide,
  setOrderSide,
  ownedQuantity,
  sellAll,
  setSellAll,
  setShowResetModal,
}: SpotTradingPanelProps) {
  const {
    isBuy,
    orderPrice,
    estimatedExecutionPrice,
    buyOrder,
    sale,
    maxBuy,
    maxSell,
    displayedAmount,
    canSubmit,
  } = buildSpotOrderPreview({
    side: orderSide,
    orderType,
    amount: tradeAmount,
    currentPrice,
    limitPrice,
    balance,
    ownedQuantity,
    sellAll,
    takeProfit,
    stopLoss,
  });

  function formatUsd(value: number | null | undefined) {
    if (value == null || !Number.isFinite(value)) return "—";

    return `$${value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits:
        value !== 0 && Math.abs(value) < 0.01 ? 8 : 2,
    })}`;
  }

  function formatPrice(value: number | null | undefined) {
    if (value == null || !Number.isFinite(value)) return "—";

    return `$${value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits:
        value >= 1000 ? 2 : value >= 1 ? 4 : 8,
    })}`;
  }

  function formatQuantity(value: number | null | undefined) {
    if (value == null || !Number.isFinite(value)) return "—";

    return value.toLocaleString(undefined, {
      maximumFractionDigits: 12,
    });
  }

  function changeAmount(value: number | "") {
    clearMessage();
    setSellAll(false);
    setTradeAmount(value);
  }

  function changeSide(side: "BUY" | "SELL") {
    if (side === orderSide) return;

    clearMessage();

    setOrderSide(side);
    setSellAll(false);
    setTradeAmount("");
  }

  function handleMax() {
    clearMessage();
    if (isBuy) {
      changeAmount(maxBuy);
      return;
    }

    if (maxSell > 0) {
      setTradeAmount("");
      setSellAll(true);
    }
  }

  return (
    <div
      id="mobile-order-entry"
      className={`bg-[#111827] border border-zinc-700 rounded-2xl p-4 h-fit xl:max-h-[calc(100dvh-240px)] xl:overflow-y-auto education-scrollbar ${
        tourStep === 3
          ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
          : ""
      }`}
    >
      <div className="mb-4 grid grid-cols-[0.9fr_1.1fr] gap-2 xl:hidden">
        <button
          onClick={() => setMobileView("TRADE")}
          className="flex h-[52px] items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 text-sm font-black text-cyan-300 transition-all duration-200 active:scale-[0.97]"
        >
          ← Back To Chart
        </button>

        <div className="flex h-[52px] flex-col items-center justify-center rounded-xl border border-cyan-500/30 bg-[#0f172a] px-2">
          <span className="text-sm font-black text-white">
            {selectedCoin}/USD
          </span>

          <span className="text-sm font-black text-white">
            {currentPrice == null
              ? "Loading..."
              : currentPrice >= 1000
              ? `$${currentPrice.toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })}`
              : currentPrice >= 1
              ? `$${currentPrice.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 3,
                })}`
              : currentPrice >= 0.01
              ? `$${currentPrice.toLocaleString(undefined, {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 5,
                })}`
              : `$${currentPrice.toLocaleString(undefined, {
                  minimumFractionDigits: 8,
                  maximumFractionDigits: 8,
                })}`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => changeSide("BUY")}
          className={`rounded-xl border px-4 py-2 text-sm font-black transition-all ${
            isBuy
              ? "border-green-500 bg-green-500/15 text-green-400"
              : "border-zinc-700 bg-[#0f172a] text-zinc-400"
          }`}
        >
          BUY
        </button>

        <button
          type="button"
          onClick={() => changeSide("SELL")}
          className={`rounded-xl border px-4 py-2 text-sm font-black transition-all ${
            !isBuy
              ? "border-red-500 bg-red-500/15 text-red-400"
              : "border-zinc-700 bg-[#0f172a] text-zinc-400"
          }`}
        >
          SELL
        </button>
      </div>

      <div className="mt-3">
        {!isBuy && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-zinc-500">
              Available
            </span>
            <span className="text-xs font-bold text-cyan-400">
              {`${formatQuantity(ownedQuantity)} ${selectedCoin}`}
            </span>
          </div>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
          <div className="min-w-0">
            <label className="mb-1 block whitespace-nowrap text-[11px] font-bold text-zinc-500">
              AMOUNT (USD)
            </label>

            <input
              onChangeCapture={clearMessage}
              type="text"
              inputMode="decimal"
              value={displayedAmount}
              placeholder="Amount"
              onChange={(e) => {
                const value = e.target.value;
                const number = Number(value);

                changeAmount(
                  value === "" || !Number.isFinite(number)
                    ? ""
                    : number
                );
              }}
              className="h-10 w-full min-w-0 rounded-xl border border-zinc-700 bg-[#0f172a] px-2 text-center text-base text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <p className="mb-1 whitespace-nowrap text-[11px] font-bold text-zinc-500">
              ORDER TYPE
            </p>

            <div className="flex h-10 overflow-hidden rounded-xl border border-zinc-700">
              <button
                type="button"
                onClick={() => { clearMessage(); setOrderType("MARKET"); }}
                className={`border-r border-zinc-700 px-2.5 text-xs font-bold ${
                  orderType === "MARKET"
                    ? "bg-cyan-500/10 text-cyan-400"
                    : "bg-[#0f172a] text-zinc-400"
                }`}
              >
                MARKET
              </button>

              <button
                type="button"
                onClick={() => { clearMessage(); setOrderType("LIMIT"); }}
                className={`px-2.5 text-xs font-bold ${
                  orderType === "LIMIT"
                    ? "bg-orange-500/10 text-orange-400"
                    : "bg-[#0f172a] text-zinc-400"
                }`}
              >
                LIMIT
              </button>
            </div>
          </div>

          {orderType === "LIMIT" && (
            <input
              onChangeCapture={clearMessage}
              type="text"
              inputMode="decimal"
              value={limitPrice}
              placeholder="Limit Price"
              onChange={(e) =>
                setLimitPrice(
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="col-span-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 text-center text-sm text-white focus:border-orange-500 focus:outline-none"
            />
          )}
        </div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-2">
        {[100, 500, 1000].map((amount) => (
          <button
            key={amount}
            type="button"
            onClick={() => changeAmount(amount)}
            className="h-10 rounded-lg border border-zinc-700 bg-[#0f172a] text-sm font-bold text-white transition-all hover:border-cyan-500 hover:text-cyan-400"
          >
            ${amount}
          </button>
        ))}

        <button
          type="button"
          onClick={handleMax}
          disabled={isBuy ? maxBuy <= 0 : maxSell <= 0}
          className={`h-10 rounded-lg text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40 ${
            !isBuy && sellAll
              ? "bg-cyan-600"
              : "bg-orange-500 hover:bg-orange-600"
          }`}
        >
          MAX
        </button>
      </div>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={() => {
          if (isBuy) {
            buyCoin();
          } else {
            sellCoin(sellAll);
            setSellAll(false);
          }
        }}
        className={`mt-3 w-full rounded-xl px-5 py-3 text-sm font-black transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
          isBuy
            ? "bg-green-500 text-black hover:bg-green-400"
            : "bg-red-500 text-white hover:bg-red-400"
        }`}
      >
        {isBuy ? "Buy" : "Sell"} {selectedCoin}
      </button>

      {isBuy && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            onChangeCapture={clearMessage}
            type="text"
            inputMode="decimal"
            placeholder="Take Profit"
            value={takeProfit}
            onChange={(e) =>
              setTakeProfit(
                e.target.value === "" ? "" : Number(e.target.value)
              )
            }
            className="w-full rounded-xl border border-zinc-700 bg-[#0f172a] px-3 py-2.5 text-center text-sm text-white focus:border-green-500 focus:outline-none"
          />

          <input
            onChangeCapture={clearMessage}
            type="text"
            inputMode="decimal"
            placeholder="Stop Loss"
            value={stopLoss}
            onChange={(e) =>
              setStopLoss(
                e.target.value === "" ? "" : Number(e.target.value)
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

            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Estimated price</span>
              <span className="font-bold text-white">
                {formatPrice(estimatedExecutionPrice)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Estimated quantity</span>
              <span className="font-bold text-cyan-400">
                {formatQuantity(isBuy ? buyOrder?.quantity : sale?.quantity)}
                {" "}{selectedCoin}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Order value</span>
              <span className="font-bold text-white">
                {formatUsd(isBuy ? buyOrder?.notional : sale?.grossProceeds)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Estimated fee</span>
              <span className="font-bold text-zinc-300">
                {formatUsd(isBuy ? buyOrder?.entryFee : sale?.exitFee)}
              </span>
            </div>

          </div>
        </details>

        <div className="flex items-center justify-between gap-2 py-3 text-xs">
          <span className="font-bold text-zinc-300">
            {isBuy ? "Total required" : "Net proceeds"}
          </span>

          <span className="font-black text-cyan-400">
            {formatUsd(isBuy ? buyOrder?.totalRequired : sale?.netProceeds)}
          </span>
        </div>

        {isBuy && (
          <details className="py-3">
            <summary className="cursor-pointer text-xs text-zinc-400">
              Position details
            </summary>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400">
                Break-even (market exit)
              </span>

              <span className="font-bold text-white">
                {formatPrice(buyOrder?.breakEvenPrice)}
              </span>
            </div>
          </details>
        )}

      </div>

      <div className="mt-3 flex justify-center">
        <button
          onClick={() => setShowResetModal(true)}
          className="bg-zinc-800 text-zinc-300 px-5 py-2 rounded-xl text-sm font-bold border border-zinc-700 transition-all hover:border-red-500 hover:text-red-400"
        >
          Reset Practice Account
        </button>
      </div>

      {displayedAmount !== "" && !canSubmit && (
        <p className="mt-2 text-xs text-amber-400">
          {!orderPrice
            ? "Enter a valid order price."
            : isBuy && buyOrder && balance < buyOrder.totalRequired
            ? "Insufficient balance, including fees."
            : !isBuy && !sale
            ? "Insufficient holdings or invalid sell amount."
            : "Check the order amount and prices."}
        </p>
      )}

      {message && (
        <p className="mt-3 text-center text-xs text-amber-400">
          {message}
        </p>
      )}
    </div>
  );
}