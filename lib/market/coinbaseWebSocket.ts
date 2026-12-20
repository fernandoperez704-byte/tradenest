"use client";

export type CoinbaseWebSocketChannel =
  | "market_trades"
  | "level2"
  | "ticker";

type CoinbaseMessageListener = (message: any) => void;

type CoinbaseSubscription = {
  productId: string;
  channel: CoinbaseWebSocketChannel;
  listeners: Set<CoinbaseMessageListener>;
  snapshotReceived: boolean;
};

let sharedSocket: WebSocket | null = null;

const activeSubscriptions = new Map<
  string,
  CoinbaseSubscription
>();

function dispatchCoinbaseMessage(message: any) {
  if (!Array.isArray(message.events)) {
    return;
  }

  for (const subscription of activeSubscriptions.values()) {
    const { productId, channel, listeners } = subscription;

    const expectedChannel =
      channel === "level2" ? "l2_data" : channel;

    if (message.channel !== expectedChannel) {
      continue;
    }

    const events = message.events.flatMap((event: any) => {
      if (channel === "market_trades") {
        const trades = Array.isArray(event.trades)
          ? event.trades.filter(
              (trade: any) => trade.product_id === productId
            )
          : [];

        return trades.length > 0
          ? [{ ...event, trades }]
          : [];
      }

      if (channel === "ticker") {
        const tickers = Array.isArray(event.tickers)
          ? event.tickers.filter(
              (ticker: any) => ticker.product_id === productId
            )
          : [];

        return tickers.length > 0
          ? [{ ...event, tickers }]
          : [];
      }

      if (event.product_id !== productId) {
        return [];
      }

      if (event.type === "snapshot") {
        subscription.snapshotReceived = true;

        return [event];
      }

      if (
        event.type === "update" &&
        subscription.snapshotReceived
      ) {
        return [event];
      }

      return [];
    });

    if (events.length === 0) {
      continue;
    }

    const filteredMessage = {
      ...message,
      events,
    };

    for (const listener of listeners) {
      try {
        listener(filteredMessage);
      } catch (error) {
        console.error(
          "Coinbase WebSocket listener failed:",
          error
        );
      }
    }
  }
}

export function createCoinbaseWebSocket() {
  return new WebSocket(
    "wss://advanced-trade-ws.coinbase.com"
  );
}

export function subscribeCoinbaseWebSocket(
  socket: WebSocket,
  productId: string,
  channel: CoinbaseWebSocketChannel,
  includeHeartbeats = true
) {
  socket.send(
    JSON.stringify({
      type: "subscribe",
      product_ids: [productId],
      channel,
    })
  );

  if (includeHeartbeats) {
    socket.send(
      JSON.stringify({
        type: "subscribe",
        channel: "heartbeats",
      })
    );
  }
}

export function unsubscribeCoinbaseWebSocket(
  socket: WebSocket,
  productId: string,
  channel: CoinbaseWebSocketChannel
) {
  if (socket.readyState !== WebSocket.OPEN) {
    return;
  }

  socket.send(
    JSON.stringify({
      type: "unsubscribe",
      product_ids: [productId],
      channel,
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

function ensureSharedCoinbaseWebSocket() {
  if (
    sharedSocket &&
    (
      sharedSocket.readyState === WebSocket.OPEN ||
      sharedSocket.readyState === WebSocket.CONNECTING
    )
  ) {
    return sharedSocket;
  }

  const socket = createCoinbaseWebSocket();

  sharedSocket = socket;

  socket.onopen = () => {
    if (sharedSocket !== socket) return;

    let includeHeartbeats = true;

    for (const subscription of activeSubscriptions.values()) {
      subscription.snapshotReceived = false;

      subscribeCoinbaseWebSocket(
        socket,
        subscription.productId,
        subscription.channel,
        includeHeartbeats
      );

      includeHeartbeats = false;
    }
  };

  socket.onmessage = (event) => {
    if (sharedSocket !== socket) return;

    try {
      const message = JSON.parse(event.data);

      dispatchCoinbaseMessage(message);
    } catch (error) {
      console.error(
        "Coinbase WebSocket message failed:",
        error
      );
    }
  };

  socket.onerror = () => {
    console.warn(
      `Coinbase WebSocket connection error. Ready state: ${socket.readyState}`
    );
  };

  socket.onclose = (event) => {
    if (sharedSocket !== socket) return;

    sharedSocket = null;

    console.warn("Coinbase shared WebSocket closed", {
      code: event.code,
      reason: event.reason || "No reason provided",
      wasClean: event.wasClean,
    });
  };

  return socket;
}

export function subscribeToCoinbaseMarket(
  productId: string,
  channel: CoinbaseWebSocketChannel,
  listener: CoinbaseMessageListener
) {
  const key = `${channel}:${productId}`;

  let subscription = activeSubscriptions.get(key);

  if (channel === "level2" && subscription) {
    throw new Error(
      "A level2 subscription already exists for this product."
    );
  }

  const isNewSubscription = !subscription;

  if (!subscription) {
    subscription = {
      productId,
      channel,
      listeners: new Set(),
      snapshotReceived: false,
    };

    activeSubscriptions.set(key, subscription);
  }

  const registeredListener: CoinbaseMessageListener =
    (message) => listener(message);

  subscription.listeners.add(registeredListener);

  const socket = ensureSharedCoinbaseWebSocket();

  if (
    isNewSubscription &&
    socket.readyState === WebSocket.OPEN
  ) {
    subscribeCoinbaseWebSocket(
      socket,
      productId,
      channel,
      false
    );
  }

  return (pageCached = false) => {
    const currentSubscription =
      activeSubscriptions.get(key);

    if (
      !currentSubscription ||
      !currentSubscription.listeners.delete(registeredListener)
    ) {
      return;
    }

    if (currentSubscription.listeners.size > 0) {
      return;
    }

    activeSubscriptions.delete(key);

    if (!sharedSocket) {
      return;
    }

    if (activeSubscriptions.size === 0) {
      const socketToClose = sharedSocket;

      sharedSocket = null;

      closeCoinbaseWebSocket(
        socketToClose,
        pageCached
      );

      return;
    }

    unsubscribeCoinbaseWebSocket(
      sharedSocket,
      productId,
      channel
    );
  };
}