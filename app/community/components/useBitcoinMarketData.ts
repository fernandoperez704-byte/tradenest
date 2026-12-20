"use client";

import { useEffect, useState } from "react";
import { subscribeToCoinbaseMarket } from "@/lib/market/coinbaseWebSocket";
import {
  getMarketIntelligence,
  type MarketIntelligence,
} from "@/lib/gabyMarketIntelligence";

export function useBitcoinMarketData() {
  const [price, setPrice] = useState<number | null>(null);
  const [change24h, setChange24h] = useState<number | null>(null);
  const [intelligence, setIntelligence] =
    useState<MarketIntelligence | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToCoinbaseMarket(
      "BTC-USD",
      "ticker",
      (message) => {
        const tickers = message.events.flatMap(
          (event: any) => event.tickers ?? []
        );

        const latestTicker = tickers[tickers.length - 1];

        if (!latestTicker) return;

        const latestPrice = Number(latestTicker.price);

        if (Number.isFinite(latestPrice) && latestPrice > 0) {
          setPrice(latestPrice);
        }
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function updateMarketStats() {
      try {
        const response = await fetch(
          "/api/prices?symbol=BTCUSDT"
        );

        if (!response.ok) return;

        const data = await response.json();
        const bitcoin = data[0];

        if (!active || !bitcoin) return;

        setChange24h(
          typeof bitcoin.change24h === "number" &&
          Number.isFinite(bitcoin.change24h)
            ? bitcoin.change24h
            : null
        );
      } catch (error) {
        console.error("Bitcoin market stats failed:", error);
      }
    }

    updateMarketStats();

    const interval = window.setInterval(
      updateMarketStats,
      60000
    );

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function updateMarketIntelligence() {
      try {
        const response = await fetch(
          "/api/candles?symbol=BTCUSDT&timeframe=1D",
          { cache: "no-store" }
        );

        if (!response.ok) return;

        const candles = await response.json();

        if (
          !active ||
          !Array.isArray(candles) ||
          candles.length <= 20
        ) {
          return;
        }

        setIntelligence(
          getMarketIntelligence(candles)
        );
      } catch (error) {
        console.error(
          "Bitcoin market intelligence failed:",
          error
        );
      }
    }

    updateMarketIntelligence();

    const interval = window.setInterval(
      updateMarketIntelligence,
      300000
    );

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  return {
    price,
    change24h,
    intelligence,
  };
}

export type BitcoinMarketData =
  ReturnType<typeof useBitcoinMarketData>;