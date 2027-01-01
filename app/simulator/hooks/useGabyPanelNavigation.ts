"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import type { InfoPanelContent } from "../components/InfoPanel";

export function useGabyPanelNavigation(
  showSimulatorGaby: boolean,
  setShowSimulatorGaby: Dispatch<SetStateAction<boolean>>
) {
const [infoPanelContent, setInfoPanelContent] =
  useState<InfoPanelContent | null>(null);

function closeInfoPanel() {
  setInfoPanelContent(null);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (
        window.innerWidth < 1280 &&
        showSimulatorGaby &&
        mobileGabyRef.current
      ) {
        const top =
          mobileGabyRef.current.getBoundingClientRect().top +
          window.scrollY - 65;

        window.scrollTo({
          top: Math.max(0, top),
          behavior: "smooth",
        });

        return;
      }

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    });
  });
}

const infoPanelRef = useRef<HTMLDivElement | null>(null);
const mobileGabyRef = useRef<HTMLDivElement | null>(null);
const restoreChartOnCloseRef = useRef(false);

useEffect(() => {
  if (!infoPanelContent) return;

  requestAnimationFrame(() => {
    const top =
      (infoPanelRef.current?.getBoundingClientRect().top ?? 0) +
      window.scrollY -
      65;

    window.scrollTo({
      top,
      behavior: "smooth",
    });
  });
}, [infoPanelContent]);

function scrollToMobileGaby() {
  if (window.innerWidth >= 1280) return;

  requestAnimationFrame(() => {
    mobileGabyRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
}

function closeSimulatorGaby() {
  restoreChartOnCloseRef.current = window.innerWidth < 1280;

  if (restoreChartOnCloseRef.current) {
    const active = document.activeElement;

    if (
      active instanceof HTMLElement &&
      mobileGabyRef.current?.contains(active)
    ) {
      active.blur();
    }
  }

  setShowSimulatorGaby(false);
}

useEffect(() => {
  if (showSimulatorGaby || !restoreChartOnCloseRef.current) {
    return;
  }

  restoreChartOnCloseRef.current = false;

  if (window.innerWidth >= 1280) return;

  const viewport = window.visualViewport;
  let frame = 0;
  let timer = 0;

  function restoreScroll() {
    cancelAnimationFrame(frame);

    frame = requestAnimationFrame(() => {
      if (window.innerWidth < 1280) {
        window.scrollTo({
          top: 0,
          behavior: "instant",
        });
      }
    });
  }

  function stopRestoring() {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);

    viewport?.removeEventListener("resize", restoreScroll);
    window.removeEventListener("resize", restoreScroll);
    window.removeEventListener("pointerdown", stopRestoring);
    window.removeEventListener("wheel", stopRestoring);
  }

  viewport?.addEventListener("resize", restoreScroll);
  window.addEventListener("resize", restoreScroll);
  window.addEventListener("pointerdown", stopRestoring);
  window.addEventListener("wheel", stopRestoring);

  restoreScroll();

  timer = window.setTimeout(stopRestoring, 700);

  return stopRestoring;
}, [showSimulatorGaby]);

function openSimulatorGaby() {
  if (showSimulatorGaby) {
    scrollToMobileGaby();
    return;
  }

  setShowSimulatorGaby(true);
}

useEffect(() => {
  if (showSimulatorGaby) {
    scrollToMobileGaby();
  }
}, [showSimulatorGaby]);


  return {
    infoPanelContent,
    setInfoPanelContent,
    closeInfoPanel,
    infoPanelRef,
    mobileGabyRef,
    scrollToMobileGaby,
    openSimulatorGaby,
    closeSimulatorGaby,
  };
}
