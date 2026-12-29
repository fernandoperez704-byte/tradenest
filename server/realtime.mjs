import { createServer } from "node:http";
import WebSocket, { WebSocketServer } from "ws";
import { createCommunityRelay } from "./communityRelay.mjs";

const symbols = [
  "NVDA", "TSLA", "AAPL", "AMD", "AMZN",
  "MSFT", "META", "GOOGL", "PLTR", "AVGO",
  "NFLX", "COIN", "MSTR", "JPM", "BAC",
  "DIS", "KO", "WMT", "COST", "XOM",
  "CVX", "LLY", "JNJ", "ORCL", "INTC",
  "SPY", "QQQ", "IWM", "DIA", "VTI",
];

const port = Number(process.env.PORT) || 3001;

const server = createServer((req, res) => {
  if (req.url === "/" || req.url === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("TradeNestX realtime server online");
    return;
  }

  res.writeHead(404);
  res.end();
});

const stockClients = new WebSocketServer({
  noServer: true,
  maxPayload: 1024,
});

const communityRelay = createCommunityRelay();

server.on("upgrade", (req, socket, head) => {
  socket.on("error", () => socket.destroy());

  if (req.url === "/community" && communityRelay) {
    communityRelay.upgrade(req, socket, head);
    return;
  }

  if (req.url !== "/") {
    socket.end(
      "HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n"
    );
    return;
  }

  stockClients.handleUpgrade(req, socket, head, (client) => {
    stockClients.emit("connection", client, req);
  });
});

stockClients.on("connection", (client) => {
  client.on("error", () => client.terminate());
  console.log("[Stock Relay] Client connected.");
});

function broadcastStock(payload) {
  const message = JSON.stringify(payload);

  for (const client of stockClients.clients) {
    if (client.readyState !== WebSocket.OPEN) continue;

    if (client.bufferedAmount > 262144) {
      client.terminate();
      continue;
    }

    client.send(message, (error) => {
      if (error) client.terminate();
    });
  }
}

const pendingStockQuotes = new Map();
let quoteFlushTimer = null;

function validQuotePrice(value) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
    ? value
    : null;
}

function validQuoteSize(value) {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
    ? value
    : null;
}

function queueStockQuote(event) {
  if (!symbols.includes(event.S)) return;

  if (
    typeof event.t !== "string" ||
    !Number.isFinite(Date.parse(event.t))
  ) return;

  const bidSizeLots = validQuoteSize(event.bs);
  const askSizeLots = validQuoteSize(event.as);

  const bestBid = bidSizeLots !== null
    ? validQuotePrice(event.bp)
    : null;

  const bestAsk = askSizeLots !== null
    ? validQuotePrice(event.ap)
    : null;

  const validSpread =
    bestBid !== null &&
    bestAsk !== null &&
    bestAsk >= bestBid;

  pendingStockQuotes.set(event.S, {
    type: "quote",
    symbol: event.S,
    bestBid,
    bestAsk,
    bidSizeLots: bestBid !== null ? bidSizeLots : null,
    askSizeLots: bestAsk !== null ? askSizeLots : null,
    spread: validSpread
      ? Number((bestAsk - bestBid).toFixed(8))
      : null,
    mid: validSpread
      ? (bestBid + bestAsk) / 2
      : null,
    timestamp: event.t,
    source: "ALPACA_IEX",
  });

  if (quoteFlushTimer !== null) return;

  quoteFlushTimer = setTimeout(() => {
    quoteFlushTimer = null;

    for (const quote of pendingStockQuotes.values()) {
      broadcastStock(quote);
    }

    pendingStockQuotes.clear();
  }, 500);
}

function clearPendingStockQuotes() {
  if (quoteFlushTimer !== null) {
    clearTimeout(quoteFlushTimer);
    quoteFlushTimer = null;
  }

  pendingStockQuotes.clear();
}

let upstream = null;
let reconnectTimer = null;
let stopping = false;

function connectAlpaca() {
  if (stopping) return;

  const ws = new WebSocket(
    "wss://stream.data.alpaca.markets/v2/iex"
  );

  upstream = ws;

  ws.on("open", () => {
    console.log("[Alpaca] Connected.");

    ws.send(JSON.stringify({
      action: "auth",
      key: process.env.ALPACA_API_KEY,
      secret: process.env.ALPACA_API_SECRET,
    }));
  });

  ws.on("message", (data) => {
    let events;

    try {
      events = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (!Array.isArray(events)) return;

    for (const event of events) {
      if (
        event.T === "success" &&
        event.msg === "authenticated"
      ) {
        console.log("[Alpaca] Authenticated.");

        ws.send(JSON.stringify({
          action: "subscribe",
          trades: symbols,
          bars: symbols,
          quotes: symbols,
        }));
      }

      if (event.T === "subscription") {
        console.log("[Alpaca] Subscription confirmed.");
      }

      if (event.T === "error") {
        console.error("[Alpaca] Error code:", event.code);
      }

      if (event.T === "t") {
        broadcastStock({
          type: "trade",
          symbol: event.S,
          price: Number(event.p),
          time: event.t,
        });
      }

      if (event.T === "q") {
        queueStockQuote(event);
      }

      if (event.T === "b") {
        broadcastStock({
          type: "bar",
          symbol: event.S,
          time: event.t,
          open: Number(event.o),
          high: Number(event.h),
          low: Number(event.l),
          close: Number(event.c),
          volume: Number(event.v),
        });
      }
    }
  });

  ws.on("error", (error) => {
    console.error("[Alpaca] Connection error:", error.message);
  });

  ws.on("close", () => {
    clearPendingStockQuotes();

    if (stopping) return;

    broadcastStock({
      type: "quoteStatus",
      connected: false,
      source: "ALPACA_IEX",
    });

    console.log("[Alpaca] Reconnecting in 5 seconds.");
    reconnectTimer = setTimeout(connectAlpaca, 5000);
  });
}

server.listen(port, "0.0.0.0", () => {
  console.log(`[Realtime] Listening on port ${port}.`);

  if (
    process.env.STOCK_STREAM_ENABLED === "false" ||
    !process.env.ALPACA_API_KEY ||
    !process.env.ALPACA_API_SECRET
  ) {
    console.log("[Stock Relay] Stock streaming disabled.");
    return;
  }

  connectAlpaca();
});

function shutdown() {
  stopping = true;
  clearPendingStockQuotes();

  if (reconnectTimer) clearTimeout(reconnectTimer);
  upstream?.terminate();

  for (const client of stockClients.clients) {
    client.terminate();
  }

  communityRelay?.close();
  stockClients.close();
  server.close();
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);