"use client";

import {
  useEffect,
  type Dispatch,
  type SetStateAction,
} from "react";

type SpotPositionFacts = {
  entryPrice: number;
  breakEvenPrice: number;
  requiredPriceMove: number;
  requiredMovePercent: number;
  entryFee: number;
  estimatedExitFee: number;
  estimatedRoundTripFees: number;
};

type SpotRiskSettings = {
  takeProfit: number | null;
  stopLoss: number | null;
};

type AccountDataOptions<
  TSymbol extends string,
  TTrade
> = {
  user: { id: string } | null | undefined;
  subscriptionLoaded: boolean;
  isPaid: boolean;
  emptyPositions: Record<TSymbol, number>;
  setPortfolioLoaded: Dispatch<SetStateAction<boolean>>;
  setBalance: (update: number | ((previous: number) => number)) => void;
  setPositions: Dispatch<SetStateAction<Record<TSymbol, number>>>;
  setAveragePrices: Dispatch<SetStateAction<Record<TSymbol, number>>>;
  setSpotPositionFacts: Dispatch<
    SetStateAction<Partial<Record<TSymbol, SpotPositionFacts>>>
  >;
  setSpotRiskSettings: Dispatch<
    SetStateAction<Partial<Record<TSymbol, SpotRiskSettings>>>
  >;
  setMessage: Dispatch<SetStateAction<string>>;
  setTrades: Dispatch<SetStateAction<TTrade[]>>;
  setTradeReviewsLoaded: Dispatch<SetStateAction<boolean>>;
  setTradeReviews: Dispatch<SetStateAction<any[]>>;
};

export function useSimulatorAccountData<
  TSymbol extends string,
  TTrade
>({
  user,
  subscriptionLoaded,
  isPaid,
  emptyPositions,
  setPortfolioLoaded,
  setBalance,
  setPositions,
  setAveragePrices,
  setSpotPositionFacts,
  setSpotRiskSettings,
  setMessage,
  setTrades,
  setTradeReviewsLoaded,
  setTradeReviews,
}: AccountDataOptions<TSymbol, TTrade>) {

useEffect(() => {
  if (!user?.id || !subscriptionLoaded || !isPaid) return;

  const accountId = user.id;

  const savedSession = localStorage.getItem(
    `tradenestx-simulator-session-${accountId}`
  );

  if (savedSession) {
    setPortfolioLoaded(true);
    return;
  }

  const controller = new AbortController();

  async function loadPortfolio() {
    try {
      const response = await fetch("/api/simulator-portfolio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          action: "GET_PORTFOLIO",
          expectedUserId: accountId,
        }),
      });

      if (!response.ok) {
        throw new Error("Portfolio loading failed");
      }

      const result = await response.json();

      if (controller.signal.aborted) return;

      const data = result.portfolio;

      if (!data) {
        setPortfolioLoaded(true);
        return;
      }

      if (typeof data.balance === "number") {
        setBalance(data.balance);
      }

      if (data.positions) setPositions({ ...emptyPositions, ...data.positions });
      if (data.averagePrices) setAveragePrices({ ...emptyPositions, ...data.averagePrices });
      if (data.spotPositionFacts) {
        setSpotPositionFacts(data.spotPositionFacts);
      }

      setSpotRiskSettings(data.spotRiskSettings ?? {});

      setPortfolioLoaded(true);
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Failed to load portfolio:", error);
      setMessage("Unable to load your portfolio. Please refresh the page.");
    }
  }

  loadPortfolio();

  return () => controller.abort();
}, [user?.id, subscriptionLoaded, isPaid]);

useEffect(() => {
  if (!user?.id || !subscriptionLoaded || !isPaid) return;

  const accountId = user.id;
  const controller = new AbortController();

  async function loadTrades() {
    try {
      const response = await fetch("/api/simulator-trades", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          action: "GET_TRADES",
          expectedUserId: accountId,
        }),
      });

      if (!response.ok) {
        throw new Error("Trade history loading failed");
      }

      const result = await response.json();

      if (controller.signal.aborted) return;

      const loadedTrades = result.trades;

      setTrades((prev) => {
        const merged = [...prev];

        loadedTrades.forEach((loaded: any) => {
          const exists = merged.some(
            (trade: any) =>
              (trade.tradeId &&
                loaded.tradeId &&
                trade.tradeId === loaded.tradeId) ||
              (trade.snapshotId &&
                loaded.snapshotId &&
                trade.snapshotId === loaded.snapshotId)
          );

          if (!exists) merged.push(loaded as any);
        });

        return merged;
      });
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Failed to load trade history:", error);
    }
  }

  loadTrades();

  return () => controller.abort();
}, [user?.id, subscriptionLoaded, isPaid]);

useEffect(() => {
  if (!subscriptionLoaded) return;

  if (!user?.id || !isPaid) {
    setTradeReviewsLoaded(true);
    return;
  }

  const accountId = user.id;
  const controller = new AbortController();

  setTradeReviewsLoaded(false);

  async function loadTradeReviews() {
    try {
      const response = await fetch("/api/simulator-trade-reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          action: "GET_REVIEWS",
          expectedUserId: accountId,
        }),
      });

      if (!response.ok) {
        throw new Error("Trade reviews loading failed");
      }

      const result = await response.json();

      if (controller.signal.aborted) return;

      setTradeReviews(result.reviews);
      setTradeReviewsLoaded(true);
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Failed to load trade reviews:", error);
    }
  }

  loadTradeReviews();

  return () => controller.abort();
}, [user?.id, subscriptionLoaded, isPaid]);
}
