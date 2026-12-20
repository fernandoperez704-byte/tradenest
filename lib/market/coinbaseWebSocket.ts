"use client";

export type CoinbaseWebSocketChannel =
  | "market_trades"
  | "level2"
  | "ticker";

export function createCoinbaseWebSocket() {
  return new WebSocket(
    "wss://advanced-trade-ws.coinbase.com"
  );
}

export function subscribeCoinbaseWebSocket(
  socket: WebSocket,
  productId: string,
  channel: CoinbaseWebSocketChannel
) {
  socket.send(
    JSON.stringify({
      type: "subscribe",
      product_ids: [productId],
      channel,
    })
  );

  socket.send(
    JSON.stringify({
      type: "subscribe",
      channel: "heartbeats",
    })
  );
}

export function closeCoinbaseWebSocket(
  socket: WebSocket,
  pageCached = false
) {
  socket.onopen = null;
  socket.onmessage = null;
  socket.onerror = null;
  socket.onclose = null;

  if (
    socket.readyState === WebSocket.OPEN ||
    socket.readyState === WebSocket.CONNECTING
  ) {
    socket.close(
      1000,
      pageCached
        ? "Page entered BFCache"
        : "Component cleanup"
    );
  }
}