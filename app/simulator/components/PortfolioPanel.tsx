type PortfolioPanelProps = {
  children: React.ReactNode;
  mobileView: "WATCHLIST" | "TRADE" | "ORDER";
  tourStep: number | null;
};

export default function PortfolioPanel({
  children,
  mobileView,
  tourStep,
}: PortfolioPanelProps) {
  return (
<div
  className={`min-w-0 w-full xl:col-span-2 ${
    mobileView === "ORDER" ? "block" : "hidden xl:block"
  }`}
>
  <div
    className={`w-full bg-black border-0 rounded-none px-1 py-2 max-xl:border-t max-xl:border-white/15 xl:bg-[color:var(--tnx-simulator-panel,#111827)] xl:p-2.5 xl:rounded-2xl xl:border xl:border-zinc-700 min-h-[90px] ${
          tourStep === 4
            ? "relative z-50 ring-4 ring-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.45)]"
            : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}