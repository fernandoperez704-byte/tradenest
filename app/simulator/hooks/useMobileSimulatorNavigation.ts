"use client";

import { useCallback, useEffect, useState } from "react";

export function useMobileSimulatorNavigation() {
  const [mobileView, setMobileViewState] = useState<"WATCHLIST" | "TRADE" | "ORDER">("WATCHLIST");

  const setMobileView = useCallback(
    (view: "WATCHLIST" | "TRADE" | "ORDER") => {
      if (window.innerWidth < 1280) {
        const currentView =
          window.history.state?.simulatorMobileView ?? "WATCHLIST";

        if (currentView !== view) {
          window.history.pushState(
            {
              ...window.history.state,
              simulatorMobileView: view,
            },
            "",
            window.location.href
          );
        }
      }

      setMobileViewState(view);
    },
    []
  );

  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      const view = event.state?.simulatorMobileView;

      if (view === "TRADE" || view === "ORDER") {
        setMobileViewState(view);
      } else {
        setMobileViewState("WATCHLIST");
      }
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return {
    mobileView,
    setMobileView,
    setMobileViewState,
  };
}
