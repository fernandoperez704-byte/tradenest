"use client";

import { useEffect, useRef, useState } from "react";
import type { AssetSymbol } from "../types/simulator";
import type { StockSymbol } from "../data/stockWatchlist";

type SimulatorSymbol = AssetSymbol | StockSymbol;

export function useMarketSelection(
  marketMode:
    | "SPOT"
    | "STOCKS"
    | "FUTURES"
    | "COINBASE_FUTURES"
    | "GLOBAL_FUTURES"
) {
  const [showMarketMenu, setShowMarketMenu] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState<AssetSymbol>("BTC");
  const [selectedStock, setSelectedStock] = useState<StockSymbol>("NVDA");
  const handleSelectSymbol = (symbol: SimulatorSymbol) => {
  if (marketMode === "STOCKS") setSelectedStock(symbol as StockSymbol);
  else setSelectedCoin(symbol as AssetSymbol);
};

const selectedSymbol = marketMode === "STOCKS" ? selectedStock : selectedCoin;

const gabyStockDestinationRef = useRef<StockSymbol | null>(null);

useEffect(() => {
  if (marketMode === "STOCKS") {
    setSelectedStock(
      gabyStockDestinationRef.current ?? "NVDA"
    );
  }

  gabyStockDestinationRef.current = null;
}, [marketMode]);

useEffect(() => {
  if (
    marketMode === "COINBASE_FUTURES" &&
    ["UNI", "ATOM", "OP", "ENS", "RENDER", "INJ", "ARB"].includes(selectedCoin)
  ) {
    setSelectedCoin("BTC");
  }
}, [marketMode, selectedCoin]);


  return {
    showMarketMenu,
    setShowMarketMenu,
    selectedCoin,
    setSelectedCoin,
    selectedStock,
    setSelectedStock,
    handleSelectSymbol,
    selectedSymbol,
    gabyStockDestinationRef,
  };
}
