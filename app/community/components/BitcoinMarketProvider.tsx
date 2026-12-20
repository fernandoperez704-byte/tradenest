"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import {
  useBitcoinMarketData,
  type BitcoinMarketData,
} from "./useBitcoinMarketData";

const BitcoinMarketContext =
  createContext<BitcoinMarketData | null>(null);

export default function BitcoinMarketProvider({
  children,
}: {
  children: ReactNode;
}) {
  const marketData = useBitcoinMarketData();

  return (
    <BitcoinMarketContext.Provider value={marketData}>
      {children}
    </BitcoinMarketContext.Provider>
  );
}

export function useSharedBitcoinMarketData() {
  const marketData = useContext(BitcoinMarketContext);

  if (!marketData) {
    throw new Error(
      "BitcoinMarketProvider is missing."
    );
  }

  return marketData;
}