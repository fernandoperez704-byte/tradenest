import {
  formatPortfolioMoney,
  formatPortfolioPrice,
  formatPortfolioQuantity,
} from "../data/portfolioDisplay";

import type {
  GlobalFuturesPendingOrder,
} from "@/lib/market/globalFuturesExecution";

import type { StockLimitOrder } from "../data/stockLimitOrders";

type PortfolioOrdersProps = {
  stockPendingOrders?: StockLimitOrder[];
  onCancelStockLimitOrder?: (orderId: string) => void;
  marketMode: "SPOT" | "FUTURES" | "COINBASE_FUTURES" | "STOCKS" | "GLOBAL_FUTURES";
  pendingLimitOrder: any;
  pendingFuturesLimitOrder: any;
  globalFuturesPendingOrders?: GlobalFuturesPendingOrder[];
  onCancelGlobalFuturesOrder?: (
    orderId: string
  ) => { ok: true } | { ok: false; error: string };
  setPendingLimitOrder: React.Dispatch<React.SetStateAction<any>>;
  setPendingFuturesLimitOrder: React.Dispatch<React.SetStateAction<any>>;
  setMessage: (message: string) => void;
};

export default function PortfolioOrders({
  marketMode,
  pendingLimitOrder,
  pendingFuturesLimitOrder,
  globalFuturesPendingOrders = [],
  stockPendingOrders = [],
  onCancelStockLimitOrder,
  onCancelGlobalFuturesOrder,
  setPendingLimitOrder,
  setPendingFuturesLimitOrder,
  setMessage,
}: PortfolioOrdersProps) {
  if (marketMode === "STOCKS") {
    return (
      <div className="space-y-2 md:space-y-3 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">
        {stockPendingOrders.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-3 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="text-base font-bold text-zinc-300">
              No Open Orders
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Pending stock limit orders will appear here.
            </p>
          </div>
        ) : stockPendingOrders.map((order) => (
          <div
            key={order.id}
            className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-2.5 md:p-3"
          >
            <div className="grid grid-cols-3 gap-x-3 gap-y-2 md:grid-cols-4 xl:grid-cols-6 xl:items-center">

              <div className="col-span-2 md:col-span-1">
                <p className="font-bold text-cyan-400">
                  {order.symbol}
                </p>
                <p className={`text-xs font-bold ${
                  order.side === "BUY"
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {order.side} LIMIT
                </p>
              </div>

              <div className="text-right md:text-left">
                <p className="text-zinc-500 text-xs">Status</p>
                <p className="text-sm font-bold text-orange-400">
                  Pending
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-xs">Limit Price</p>
                <p className="text-sm font-bold text-cyan-400">
                  {formatPortfolioPrice(order.limitPrice)}
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-xs">Shares</p>
                <p className="text-sm font-bold text-white">
                  {order.quantity.toLocaleString()}
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-xs">Order Value</p>
                <p className="text-sm font-bold text-white">
                  {formatPortfolioMoney(
                    order.quantity * order.limitPrice
                  )}
                </p>
              </div>

              <div className="col-span-3 flex justify-end items-center md:col-span-1">
                <button
                  type="button"
                  onClick={() => onCancelStockLimitOrder?.(order.id)}
                  className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 transition-all hover:bg-red-500/20"
                >
                  Cancel
                </button>
              </div>

            </div>

            <details className="mt-2">
              <summary className="cursor-pointer select-none text-xs font-medium text-cyan-400 hover:text-cyan-300">
                Details
              </summary>

              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-zinc-400 md:grid-cols-4">
                <p>
                  {order.side === "BUY"
                    ? `Reserved cash: ${formatPortfolioMoney(order.reservedCash)}`
                    : `Reserved shares: ${order.quantity}`}
                </p>
                <p>
                  Take profit: {order.risk?.takeProfit != null
                    ? formatPortfolioPrice(order.risk.takeProfit)
                    : "Not set"}
                </p>
                <p>
                  Stop loss: {order.risk?.stopLoss != null
                    ? formatPortfolioPrice(order.risk.stopLoss)
                    : "Not set"}
                </p>
                <p>Market: US Stocks</p>
              </div>
            </details>
          </div>
        ))}
      </div>
    );
  }

  if (marketMode === "SPOT") {
    const order = pendingLimitOrder;

    const fixedQuantity =
      typeof order?.quantity === "number" &&
      Number.isFinite(order.quantity) &&
      order.quantity > 0
        ? order.quantity
        : null;

    const estimatedQuantity =
      fixedQuantity ??
      (
        typeof order?.amount === "number" &&
        typeof order?.limitPrice === "number" &&
        order.limitPrice > 0
          ? order.amount / order.limitPrice
          : null
      );

    return (
      <div className="space-y-2 max-h-[460px] xl:max-h-[520px] overflow-y-auto scrollbar-hide">
        {!order ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-3 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="font-bold text-zinc-300">No Open Orders</p>
          </div>
        ) : (
          <div className="rounded-xl border border-cyan-500/30 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 p-3">
            <div className="grid grid-cols-3 items-center gap-x-2 gap-y-2 break-words [&>div]:min-w-0 xl:flex xl:justify-between xl:gap-x-3">

              <div>
                <p className="font-bold text-cyan-400">
                  {order.coin}
                </p>

                <p className={`text-xs font-bold ${
                  order.side === "BUY"
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {order.side} LIMIT
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Limit Price</p>
                <p className="text-sm font-bold text-cyan-400">
                  {formatPortfolioPrice(order.limitPrice)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">
                  {fixedQuantity === null ? "Est. quantity" : "Quantity"}
                </p>
                <p className="text-sm font-bold text-white">
                  {formatPortfolioQuantity(estimatedQuantity)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Order value</p>
                <p className="text-sm font-bold text-white">
                  {formatPortfolioMoney(order.amount)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Status</p>
                <p className="text-xs font-bold text-orange-400">
                  Pending
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPendingLimitOrder(null);
                  setMessage("Limit order cancelled.");
                }}
                className="min-h-[34px] w-full max-w-[100px] justify-self-end rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 xl:w-auto"
              >
                Cancel
              </button>

            </div>
          </div>
        )}
      </div>
    );
  }

  if (marketMode === "GLOBAL_FUTURES") {
    const format = (value: number, decimals = 12) =>
      value.toLocaleString(undefined, {
        maximumFractionDigits: decimals,
      });

    return (
      <div className="space-y-2 max-h-[460px] xl:max-h-[520px] overflow-y-auto scrollbar-hide">
        {globalFuturesPendingOrders.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-3 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="font-bold text-zinc-300">No Open Orders</p>
          </div>
        ) : globalFuturesPendingOrders.map(order => (
          <div
            key={order.id}
            className="rounded-xl border border-cyan-500/30 bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 p-3"
          >
            <div className="grid grid-cols-3 items-center gap-x-2 gap-y-2 break-words [&>div]:min-w-0 xl:flex xl:justify-between xl:gap-x-3">
              <div>
                <p className="font-bold text-cyan-400">
                  {order.symbol} PERP
                </p>
                <p className={`text-xs font-bold ${
                  order.request.side === "LONG"
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {order.request.side} LIMIT
                </p>
                <p className="text-xs font-bold text-orange-400">
                  Pending
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Limit Price</p>
                <p className="text-sm font-bold text-cyan-400">
                  ${format(order.limitPrice)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Quantity</p>
                <p className="text-sm font-bold text-white">
                  {format(order.quantity)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Leverage</p>
                <p className="text-sm font-bold text-white">
                  {format(order.request.leverage, 2)}x
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Notional (est.)</p>
                <p className="text-sm font-bold text-white">
                  {formatPortfolioMoney(order.quantity * order.limitPrice)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const result = onCancelGlobalFuturesOrder?.(order.id);

                  if (result) {
                    setMessage(
                      result.ok ? "Order cancelled." : result.error
                    );
                  }
                }}
                className="col-span-1 min-h-[34px] w-full max-w-[100px] justify-self-end rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 xl:w-auto"
              >
                Cancel
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (["COINBASE_FUTURES"].includes(marketMode)) {
    const order = pendingFuturesLimitOrder;

    function positive(value: unknown): number | null {
      if (
        typeof value !== "number" &&
        !(typeof value === "string" && value.trim())
      ) {
        return null;
      }

      const number = Number(value);

      return Number.isFinite(number) && number > 0
        ? number
        : null;
    }

    function money(value: unknown) {
      const number = positive(value);

      return number !== null
        ? `$${number.toFixed(2)}`
        : "—";
    }

    const amount = positive(order?.amount);

    const contracts =
      amount !== null && Number.isInteger(amount)
        ? amount
        : null;

    const contractSize = positive(order?.contractSize);
    const limitPrice = positive(order?.limitPrice);
    const leverage = positive(order?.leverage);

    const estimatedNotional =
      contracts !== null &&
      contractSize !== null &&
      limitPrice !== null
        ? contracts * contractSize * limitPrice
        : null;

    return (
      <div className="space-y-2 md:space-y-3 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">
        {!order ? (
          <div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-3 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
            <p className="text-base font-bold text-zinc-300">
              No Open Orders
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Pending futures limit orders will appear here.
            </p>
          </div>
        ) : (
          <div className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-2.5 md:p-3">
            <div className="grid grid-cols-3 gap-x-3 gap-y-2 md:grid-cols-4 xl:grid-cols-7 xl:items-center">

              <div className="col-span-2 md:col-span-1">
                <p className="font-bold text-cyan-400">
                  {order.coin ?? "—"} PERP
                </p>
                <p className={`text-xs font-bold ${
                  order.side === "LONG"
                    ? "text-green-400"
                    : order.side === "SHORT"
                      ? "text-red-400"
                      : "text-zinc-400"
                }`}>
                  {order.side ?? "—"} LIMIT
                </p>
              </div>

              <div className="text-right md:text-left">
                <p className="text-zinc-500 text-xs">Status</p>
                <p className="text-sm font-bold text-orange-400">
                  Pending
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-xs">
                  Limit price
                </p>
                <p className="text-sm font-bold text-cyan-400">
                  {money(limitPrice)}
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-xs">
                  Contracts
                </p>
                <p className="text-sm font-bold text-white">
                  {contracts ?? "—"}
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-xs">
                  Est. leverage
                </p>
                <p className="text-sm font-bold text-white">
                  {leverage !== null
                    ? `${Number(leverage.toFixed(2))}x`
                    : "—"}
                </p>
              </div>

              <div className="col-span-2 md:col-span-1">
                <p className="text-zinc-500 text-xs">
                  Est. notional
                </p>
                <p className="text-sm font-bold text-white">
                  {money(estimatedNotional)}
                </p>
              </div>

              <div className="flex justify-end items-center">
                <button
                  onClick={() => {
                    setPendingFuturesLimitOrder(null);
                    setMessage("Limit order canceled.");
                  }}
                  className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 transition-all hover:bg-red-500/20"
                >
                  Cancel
                </button>
              </div>
            </div>

            <details className="mt-2">
              <summary className="cursor-pointer select-none text-xs font-medium text-cyan-400 hover:text-cyan-300">
                Details
              </summary>

              <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-zinc-400">
                <p>
                  Contract size: {contractSize ?? "—"}
                  {" "}{order.coin ?? ""}
                </p>
                <p>
                  Take profit: {positive(order.takeProfit) !== null
                    ? money(order.takeProfit)
                    : "Not set"}
                </p>
                <p>
                  Stop loss: {positive(order.stopLoss) !== null
                    ? money(order.stopLoss)
                    : "Not set"}
                </p>
                <p>Market: US Futures</p>
              </div>
            </details>
          </div>
        )}
      </div>
    );
  }

const activePendingOrder =
  marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES"
    ? pendingFuturesLimitOrder
    : pendingLimitOrder;

  return (
    <div className="space-y-4 max-h-[460px] xl:max-h-[520px] overflow-y-scroll scrollbar-hide pr-2">
      {!activePendingOrder ? (
<div className="rounded-xl border border-zinc-800 bg-[#18181b] px-4 py-6 text-center max-xl:border-0 max-xl:rounded-none max-xl:bg-transparent max-xl:py-2.5">
  <p className="text-base font-bold text-zinc-300">No Open Orders</p>
  <p className="mt-1 text-sm text-zinc-500">
    Pending {marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES" ? "futures" : "spot"} limit orders will appear here.
  </p>
</div>
      ) : (
        <div className="bg-[color:var(--tnx-simulator-control,#0f172a)] max-xl:bg-zinc-900/80 border border-cyan-500/30 rounded-xl p-3">
          <div className={
  marketMode === "COINBASE_FUTURES"
    ? "grid grid-cols-2 md:grid-cols-4 xl:flex xl:justify-between xl:gap-4 xl:items-start"
    : "grid grid-cols-2 md:grid-cols-4 xl:flex xl:justify-between xl:gap-4 xl:items-center"
}>

<div>
  <p className="text-base font-black text-cyan-400">LIMIT</p>
  <p className="text-xs text-zinc-500">
    {activePendingOrder.coin}
    {marketMode === "COINBASE_FUTURES" ? " PERP" : ""}
  </p>
</div>

            <div>
              <p className="text-zinc-500 text-xs">Side</p>
              <p className="text-sm font-bold text-white">
                {activePendingOrder.side}
              </p>
            </div>

            <div>
              <p className="text-zinc-500 text-xs">Limit Price</p>
              <p className="text-sm font-bold text-cyan-400">
                ${activePendingOrder.limitPrice.toLocaleString()}
              </p>
            </div>

<div>
  <p className="text-zinc-500 text-xs">
    {marketMode === "COINBASE_FUTURES" ? "Contracts" : "Amount"}
  </p>

<p className="text-sm font-bold text-white">
  {marketMode === "COINBASE_FUTURES" ? activePendingOrder.amount : `$${activePendingOrder.amount}`}
</p>
{marketMode === "COINBASE_FUTURES" && (
  <p className="text-xs text-zinc-500">
    {activePendingOrder.contractSize ?? "—"} {activePendingOrder.coin} each
  </p>
)}

</div>

<div>
  <p className="text-zinc-500 text-xs">Market</p>
  <p className="text-sm font-bold text-white">
    {marketMode === "COINBASE_FUTURES"
      ? "US Futures"
      : activePendingOrder.mode}
  </p>
</div>

{(marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") && (
  <div>
    <p className="text-zinc-500 text-xs">Leverage</p>
    <p className="text-sm font-bold text-white">
      {activePendingOrder.leverage ?? 1}x
    </p>
  </div>
)}

            <div>
              <p className="text-zinc-500 text-xs">Status</p>
              <p className="text-sm font-bold text-orange-400">
                Pending
              </p>
            </div>

<div>
  <p className="text-zinc-500 text-xs">
    {marketMode === "COINBASE_FUTURES" ? "Notional" : "Waiting For"}
  </p>
  <p className="text-sm font-bold text-white">
    {marketMode === "COINBASE_FUTURES"
      ? `$${Number(activePendingOrder.positionSize ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`
      : "Fill"}
  </p>
</div>

            <div className="flex shrink-0 justify-end">
              <button
                onClick={() => {
if (marketMode === "FUTURES" || marketMode === "COINBASE_FUTURES") {
  setPendingFuturesLimitOrder(null);
} else {
  setPendingLimitOrder(null);
}

                  setMessage("Limit order canceled.");
                }}
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 transition-all hover:bg-red-500/20"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}