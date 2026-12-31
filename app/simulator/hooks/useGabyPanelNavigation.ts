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
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  });
}

const infoPanelRef = useRef<HTMLDivElement | null>(null);
const mobileGabyRef = useRef<HTMLDivElement | null>(null);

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
  };
}
