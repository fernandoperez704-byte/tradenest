"use client";

import { useEffect, useRef, useState } from "react";

export function useMarketScanner(
  marketMode:
    | "SPOT"
    | "STOCKS"
    | "FUTURES"
    | "COINBASE_FUTURES"
    | "GLOBAL_FUTURES"
) {
  const [showMarketScanner, setShowMarketScanner] =
    useState<"SPOT" | "STOCKS" | null>(null);

  const scannerMarketMode =
    marketMode === "SPOT" || marketMode === "STOCKS"
      ? marketMode
      : null;

  const scannerActive =
    scannerMarketMode !== null &&
    showMarketScanner === scannerMarketMode;

  const scannerPanelRef = useRef<HTMLDivElement>(null);

  function scrollBackToChart() {
    requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    });
  }

  function closeMarketScanner() {
    setShowMarketScanner(null);
    scrollBackToChart();
  }

  useEffect(() => {
    if (!scannerActive) return;

    const panel = scannerPanelRef.current;

    if (!panel) return;

    let frame = 0;

    function revealScanner() {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const bounds = panel!.getBoundingClientRect();

        const availableHeight =
          window.innerHeight - 85;

        const top =
          bounds.height > availableHeight
            ? bounds.top + window.scrollY - 65
            : bounds.bottom +
              window.scrollY -
              window.innerHeight +
              16;

        window.scrollTo({
          top: Math.max(0, top),
          behavior: "smooth",
        });
      });
    }

    const observer = new ResizeObserver(
      revealScanner
    );

    observer.observe(panel);

    revealScanner();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scannerActive]);

  useEffect(() => {
    setShowMarketScanner(null);
  }, [marketMode]);

  useEffect(() => {
    const desktop = window.matchMedia(
      "(min-width: 1280px)"
    );

    function closeScannerOnMobile() {
      if (!desktop.matches) {
        setShowMarketScanner(null);
      }
    }

    desktop.addEventListener(
      "change",
      closeScannerOnMobile
    );

    return () => {
      desktop.removeEventListener(
        "change",
        closeScannerOnMobile
      );
    };
  }, []);

  return {
    setShowMarketScanner,
    scannerMarketMode,
    scannerActive,
    scannerPanelRef,
    scrollBackToChart,
    closeMarketScanner,
  };
}
