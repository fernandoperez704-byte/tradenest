export type SimulatorTheme = "classic" | "black";

export const SIMULATOR_THEME_KEY = "tradenestx-simulator-theme";

export function getSimulatorChartPalette(
  container: HTMLElement,
  desktop: MediaQueryList
) {
  const classic =
    desktop.matches &&
    container.closest("[data-simulator-theme]")
      ?.getAttribute("data-simulator-theme") !== "black";

  return {
    background: classic ? "#0f172a" : "#000000",
    grid: classic ? "#1f2937" : "#18181b",
  };
}

export function watchSimulatorChartTheme(
  container: HTMLElement,
  desktop: MediaQueryList,
  update: () => void
) {
  const root = container.closest("[data-simulator-theme]");
  const observer = new MutationObserver(() => update());

  if (root) {
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-simulator-theme"],
    });
  }

  desktop.addEventListener("change", update);

  return () => {
    observer.disconnect();
    desktop.removeEventListener("change", update);
  };
}
