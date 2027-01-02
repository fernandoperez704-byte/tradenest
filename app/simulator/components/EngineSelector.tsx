import React, { useEffect, useRef, useState } from "react";
import { Shield, TrendingUp, Target, Check } from "lucide-react";

export type EngineType =
  | "trendBias"
  | "riskZone"
  | "entryQuality"
  | "tradeManagement";

interface EngineSelectorProps {
  activeEngines: EngineType[];
  onToggleEngine: (engine: EngineType) => void;
  engineData: Partial<Record<EngineType, string>>;
  onOpen?: () => void;
}

const engines: {
  id: EngineType;
  label: string;
  description: string;
  icon: React.ElementType;
}[] = [
{
  id: "trendBias",
  label: "Trend Bias Engine",
  description:
    "Measures how often your trades follow the overall market trend.",
  icon: TrendingUp,
},
{
  id: "riskZone",
  label: "Risk Allocation",
  description:
    "Measures how responsibly you allocate capital using exposure, margin and leverage.",
  icon: Shield,
},
{
  id: "entryQuality",
  label: "Entry Quality",
  description:
    "Measures how often your entries occur under favorable market conditions.",
  icon: Target,
},
{
  id: "tradeManagement",
  label: "Exit Management",
  description:
    "Measures how effectively you manage exits, protect profits and control losses.",
  icon: Target,
},
];

export const EngineSelector: React.FC<EngineSelectorProps> = ({
  activeEngines,
  onToggleEngine,
  engineData,
  onOpen,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const engineDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: PointerEvent) => {
      if (
        engineDropdownRef.current &&
        !engineDropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, [isOpen]);

  const MAX_ENGINES = 3;

  return (
    <div ref={engineDropdownRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => { if (!isOpen) onOpen?.(); setIsOpen((prev) => !prev); }}
        className="group gap-2 rounded-md border border-zinc-700 bg-zinc-900/80 xl:bg-[color:var(--tnx-simulator-control,#111827)] px-3 py-0 text-[11px] font-bold text-zinc-400 inline-flex h-8 items-center justify-center xl:h-7 transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 hover:border-cyan-400 hover:text-cyan-400 max-xl:active:border-cyan-400 max-xl:active:text-cyan-400"
      >


        <span>ENGINES</span>

        <span className="text-cyan-400">▾</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-60 max-w-[calc(100vw-32px)] max-h-[60vh] overflow-y-auto scrollbar-hide rounded-xl border border-zinc-700 bg-zinc-900 xl:bg-[color:var(--tnx-simulator-raised,#0f172a)] p-2 shadow-2xl md:left-auto md:right-0 md:w-72 md:max-h-none md:overflow-visible">
          {engines.map((engine) => {
            const isActive = activeEngines.includes(engine.id);

            const isDisabled =
              !isActive && activeEngines.length >= MAX_ENGINES;

            const Icon = engine.icon;

            const status = engineData[engine.id] || "No trade data";

return (
  <div
    key={engine.id}
    className="group relative mb-1 last:mb-0"
  >
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => onToggleEngine(engine.id)}
      className={`flex w-full items-center gap-3 min-h-14 rounded-lg p-3 text-left transition-none max-xl:transition-all max-xl:duration-200 max-xl:enabled:active:scale-[0.98] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
        isActive
          ? "bg-cyan-500/10 text-cyan-400"
          : isDisabled
          ? "cursor-not-allowed text-zinc-600 opacity-50"
          : "text-zinc-300 enabled:hover:bg-cyan-500/5 enabled:hover:text-cyan-400 enabled:hover:ring-1 enabled:hover:ring-inset enabled:hover:ring-cyan-400/60"
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          isActive
            ? "bg-cyan-500/15"
            : "bg-white/[0.06]"
        }`}
      >
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold">
          {engine.label}
        </p>

        <p
          className={`mt-0.5 truncate text-[11px] ${
            isActive
              ? "text-cyan-300/80"
              : "text-zinc-400"
          }`}
        >
          {status}
        </p>
      </div>

      {isActive && (
        <Check className="h-4 w-4 shrink-0 text-cyan-400" />
      )}
    </button>

<div className="pointer-events-none absolute right-full top-1/2 z-[100] mr-3 hidden w-[260px] min-w-[260px] shrink-0 -translate-y-1/2 whitespace-normal rounded-lg border border-cyan-500/20 bg-zinc-900 xl:bg-[color:var(--tnx-simulator-raised,#111827)] p-3 opacity-0 shadow-2xl transition-opacity duration-200 lg:block lg:group-hover:opacity-100">
  <p className="text-sm font-bold text-cyan-400">
    {engine.label}
  </p>

  <p className="mt-1 text-xs leading-5 text-zinc-300">
    {engine.description}
  </p>
</div>
  </div>
);
          })}

          {activeEngines.length >= MAX_ENGINES && (
            <p className="px-3 pb-1 pt-2 text-[10px] text-zinc-400">
              Remove one active engine to select another.
            </p>
          )}
        </div>
      )}
    </div>
  );
};