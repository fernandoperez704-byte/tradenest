"use client";

import {
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import {
  getGlobalFuturesProductId,
} from "@/lib/market/globalFuturesAssets";

import {
  GLOBAL_FUTURES_CHART_RESOLUTIONS,
  aggregateGlobalFuturesCandles,
  getGlobalFuturesBucketStart,
  getGlobalFuturesSourceTail,
  normalizeGlobalFuturesLiveCandle,
  upsertGlobalFuturesCandle,
  type GlobalFuturesCandle,
} from "@/lib/market/globalFuturesChart";

export type GlobalFuturesChartSeed = {
  symbol: string;
  timeframe: string;
  resolution: string;
  snapshotAt: number;
  candles: GlobalFuturesCandle[];
  sourceCandles: GlobalFuturesCandle[];
};

export type GlobalFuturesLiveStatus =
  | "idle"
  | "connecting"
  | "live"
  | "syncing"
  | "reconnecting";

function normalizeHistoricalCandles(
  value: unknown
): GlobalFuturesCandle[] | null {
  if (!Array.isArray(value)) return null;

  const candles: GlobalFuturesCandle[] = [];

  let previousTime = 0;

  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      typeof item.time !== "string"
    ) {
      return null;
    }

    const candle = normalizeGlobalFuturesLiveCandle({
      tick: Number(item.time),
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
      volume: item.volume,
    });

    if (
      !candle ||
      Number(candle.time) <= previousTime
    ) {
      return null;
    }

    previousTime = Number(candle.time);
    candles.push(candle);
  }

  return candles;
}

export function normalizeGlobalFuturesChartSeed(
  value: unknown,
  symbol: string,
  timeframe: string
): GlobalFuturesChartSeed | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const item = value as Record<string, unknown>;

  const config =
    GLOBAL_FUTURES_CHART_RESOLUTIONS[timeframe];

  if (
    !config ||
    item.resolution !== config.resolution ||
    typeof item.snapshotAt !== "number" ||
    !Number.isFinite(item.snapshotAt)
  ) {
    return null;
  }

  const candles =
    normalizeHistoricalCandles(item.candles);

  const sourceCandles =
    normalizeHistoricalCandles(item.sourceCandles);

  if (!candles || !sourceCandles) return null;

  if (candles.length > 0 && sourceCandles.length === 0) {
    return null;
  }

  return {
    symbol,
    timeframe,
    resolution: config.resolution,
    snapshotAt: item.snapshotAt,
    candles,
    sourceCandles,
  };
}

function sameCandle(
  first: GlobalFuturesCandle,
  second: GlobalFuturesCandle
): boolean {
  return (
    first.time === second.time &&
    first.open === second.open &&
    first.high === second.high &&
    first.low === second.low &&
    first.close === second.close &&
    first.volume === second.volume
  );
}

export function useGlobalFuturesLiveCandles({
  enabled,
  symbol,
  timeframe,
  seed,
  setHistory,
}: {
  enabled: boolean;
  symbol: string;
  timeframe: string;
  seed: GlobalFuturesChartSeed | null;
  setHistory: Dispatch<
    SetStateAction<GlobalFuturesCandle[]>
  >;
}) {
  const [status, setStatus] =
    useState<GlobalFuturesLiveStatus>("idle");

  useEffect(() => {
    if (
      !enabled ||
      process.env.NODE_ENV !== "development" ||
      !seed ||
      seed.symbol !== symbol ||
      seed.timeframe !== timeframe
    ) {
      setStatus("idle");
      return;
    }

    const productId = getGlobalFuturesProductId(symbol);

    if (!productId) return;

    const channel =
      `chart.trades.${productId}.${seed.resolution}`;

    const sourceDuration =
      seed.resolution === "1D"
        ? 86400000
        : Number(seed.resolution) * 60000;

    if (
      !Number.isFinite(sourceDuration) ||
      sourceDuration <= 0
    ) {
      return;
    }

    const fullHistory =
      timeframe === "1W" || timeframe === "1MO";

    let displayed = seed.candles;
    let sourceCandles = seed.sourceCandles;

    let stopped = false;
    let connectionCount = 0;
    let retryCount = 0;

    let socket: WebSocket | null = null;

    let reconnectTimer:
      ReturnType<typeof setTimeout> | undefined;

    let connectionTimer:
      ReturnType<typeof setTimeout> | undefined;

    let syncController: AbortController | null = null;

    function applyCandle(incoming: GlobalFuturesCandle) {
      if (stopped) return;

      const time = Number(incoming.time);

      if (
        sourceCandles.length > 0 &&
        time < Number(sourceCandles[0].time)
      ) {
        return;
      }

      const existing = sourceCandles.find(
        (candle) => candle.time === incoming.time
      );

      if (existing && sameCandle(existing, incoming)) {
        return;
      }

      sourceCandles = upsertGlobalFuturesCandle(
        sourceCandles,
        incoming
      );

      const bucket = getGlobalFuturesBucketStart(
        time,
        timeframe
      );

      const updated = aggregateGlobalFuturesCandles(
        sourceCandles,
        timeframe
      ).find(
        (candle) => Number(candle.time) === bucket
      );

      if (!updated) return;

      displayed = upsertGlobalFuturesCandle(
        displayed,
        updated
      );

      if (!fullHistory) {
        displayed = displayed.slice(-600);
      }

      sourceCandles = getGlobalFuturesSourceTail(
        sourceCandles,
        displayed,
        timeframe
      );

      setHistory(displayed);
    }

    function scheduleReconnect() {
      if (stopped || reconnectTimer !== undefined) {
        return;
      }

      setStatus("reconnecting");

      const delay = Math.min(
        1000 * 2 ** Math.min(retryCount++, 4),
        15000
      );

      reconnectTimer = setTimeout(() => {
        reconnectTimer = undefined;

        if (!stopped) connect();
      }, delay);
    }

    function connect() {
      if (stopped) return;

      const isReconnect = connectionCount++ > 0;

      setStatus(
        isReconnect ? "reconnecting" : "connecting"
      );

      let ws: WebSocket;

      try {
        ws = new WebSocket(
          "wss://streams.drb.coinbase.com/ws/api/v2"
        );
      } catch {
        scheduleReconnect();
        return;
      }

      socket = ws;

      let firstMessage = true;
      let syncing = false;

      const pending =
        new Map<number, GlobalFuturesCandle>();

      function isActive() {
        return !stopped && socket === ws;
      }

      function buffer(candle: GlobalFuturesCandle) {
        pending.set(Number(candle.time), candle);
      }

      async function recoverHistory() {
        if (!isActive() || syncing) return;

        syncing = true;
        setStatus("syncing");

        const controller = new AbortController();
        syncController = controller;

        const timeout = setTimeout(
          () => controller.abort(),
          25000
        );

        try {
          const params = new URLSearchParams({
            symbol,
            timeframe,
            live: "1",
          });

          const response = await fetch(
            `/api/global-futures-candles?${params}`,
            {
              cache: "no-store",
              signal: controller.signal,
            }
          );

          if (!response.ok) {
            throw new Error("Candle recovery failed.");
          }

          const recovered =
            normalizeGlobalFuturesChartSeed(
              await response.json(),
              symbol,
              timeframe
            );

          if (!recovered) {
            throw new Error("Invalid recovery data.");
          }

          if (
            !isActive() ||
            ws.readyState !== WebSocket.OPEN
          ) {
            return;
          }

          displayed = recovered.candles;
          sourceCandles = recovered.sourceCandles;

          setHistory(displayed);

          const latestSourceTime = Number(
            sourceCandles.at(-1)?.time ?? 0
          );

          const buffered = Array.from(
            pending.values()
          ).sort(
            (a, b) => Number(a.time) - Number(b.time)
          );

          pending.clear();

          for (const candle of buffered) {
            const time = Number(candle.time);

            if (time < latestSourceTime) continue;

            const existing = sourceCandles.find(
              (item) => item.time === candle.time
            );

            // Do not replace a newer historical snapshot
            // with an older buffered cumulative value.
            if (
              existing &&
              candle.volume < existing.volume
            ) {
              continue;
            }

            applyCandle(candle);
          }

          retryCount = 0;
          setStatus("live");
        } catch (error) {
          if (isActive()) {
            console.error(
              "Global Futures history recovery failed:",
              error
            );

            ws.close();
          }
        } finally {
          clearTimeout(timeout);

          if (syncController === controller) {
            syncController = null;
          }

          syncing = false;
        }
      }

      connectionTimer = setTimeout(() => {
        if (isActive()) ws.close();
      }, 15000);

      ws.onopen = () => {
        if (!isActive()) return;

        ws.send(JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "public/subscribe",
          params: {
            channels: [channel],
          },
        }));
      };

      ws.onmessage = (event) => {
        if (
          !isActive() ||
          typeof event.data !== "string"
        ) {
          return;
        }

        try {
          const message = JSON.parse(event.data);

          if (message.id === 1) {
            if (
              message.error ||
              !Array.isArray(message.result) ||
              !message.result.includes(channel)
            ) {
              ws.close();
              return;
            }

            clearTimeout(connectionTimer);
            connectionTimer = undefined;

            if (!isReconnect) {
              setStatus("live");
            }

            return;
          }

          if (message.params?.channel !== channel) {
            return;
          }

          const candle =
            normalizeGlobalFuturesLiveCandle(
              message.params.data
            );

          if (!candle) return;

          if (syncing) {
            buffer(candle);
            return;
          }

          const time = Number(candle.time);

          const latestTime = Number(
            sourceCandles.at(-1)?.time ?? 0
          );

          const needsRecovery =
            (
              firstMessage &&
              (
                isReconnect ||
                (latestTime > 0 && time > latestTime)
              )
            ) ||
            (
              latestTime > 0 &&
              time > latestTime + sourceDuration
            );

          const wasFirst = firstMessage;
          firstMessage = false;

          if (needsRecovery) {
            buffer(candle);
            void recoverHistory();
            return;
          }

          const existing = sourceCandles.find(
            (item) => item.time === candle.time
          );

          if (
            wasFirst &&
            existing &&
            candle.volume < existing.volume
          ) {
            return;
          }

          applyCandle(candle);

          retryCount = 0;
          setStatus("live");
        } catch {
          // Ignore malformed public market messages.
        }
      };

      ws.onerror = () => {
        if (isActive()) ws.close();
      };

      ws.onclose = () => {
        if (!isActive()) return;

        clearTimeout(connectionTimer);
        connectionTimer = undefined;

        syncController?.abort();
        syncController = null;

        socket = null;

        scheduleReconnect();
      };
    }

    connect();

    return () => {
      stopped = true;

      clearTimeout(connectionTimer);
      clearTimeout(reconnectTimer);

      syncController?.abort();

      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        socket.close();
      }
    };
  }, [
    enabled,
    symbol,
    timeframe,
    seed,
    setHistory,
  ]);

  return status;
}
