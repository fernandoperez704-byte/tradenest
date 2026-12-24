import { createServer } from "node:http";
import WebSocket, { WebSocketServer } from "ws";
import { createCommunityRelay } from "./communityRelay.mjs";

const symbols = [
  "NVDA", "TSLA", "AAPL", "AMD", "AMZN",
  "MSFT", "META", "GOOGL", "PLTR", "AVGO",
  "NFLX", "COIN", "MSTR", "JPM", "BAC",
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
    if (stopping) return;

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