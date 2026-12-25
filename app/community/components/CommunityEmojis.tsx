"use client";

import { useEffect, useId, useRef, useState } from "react";

type MarketEmoji = {
  code: string;
  name: string;
  x: number;
  y: number;
  sheet: string;
};

const MARKET_MADNESS: MarketEmoji[] = [
  { code: ":whale_attack:", name: "Whale Attack", x: 0, y: 0 },
  { code: ":freefall:", name: "Freefall", x: 1, y: 0 },
  { code: ":shooting_star:", name: "Shooting Star", x: 2, y: 0 },
  { code: ":bull_stampede:", name: "Bull Stampede", x: 0, y: 1 },
  { code: ":angry_bear:", name: "Angry Bear", x: 1, y: 1 },
  { code: ":market_panic:", name: "Market Panic", x: 2, y: 1 },
  { code: ":sneaky_whale:", name: "Sneaky Whale", x: 0, y: 2 },
  { code: ":dead_market:", name: "Dead Market", x: 1, y: 2 },
  { code: ":whipsaw:", name: "Whipsaw", x: 2, y: 2 },
].map((emoji) => ({
  ...emoji,
  sheet: "market-madness.webp",
}));

const TRADER_MEMES: MarketEmoji[] = [
  { code: ":to_the_moon:", name: "To the Moon", x: 0, y: 0 },
  { code: ":diamond_hands:", name: "Diamond Hands", x: 1, y: 0 },
  { code: ":paper_hands:", name: "Paper Hands", x: 2, y: 0 },
  { code: ":fomo:", name: "FOMO", x: 0, y: 1 },
  { code: ":rug_pull:", name: "Rug Pull", x: 1, y: 1 },
  { code: ":bag_holder:", name: "Bag Holder", x: 2, y: 1 },
  { code: ":rekt:", name: "REKT", x: 0, y: 2 },
  { code: ":hopium:", name: "Hopium", x: 1, y: 2 },
  { code: ":calm_in_chaos:", name: "Calm in Chaos", x: 2, y: 2 },
].map((emoji) => ({
  ...emoji,
  sheet: "trader-memes.webp",
}));

const TRADER_LIFE: MarketEmoji[] = [
  { code: ":king:", name: "King Trader", x: 0, y: 0 },
  { code: ":money_rain:", name: "Money Rain", x: 1, y: 0 },
  { code: ":empty_wallet:", name: "Empty Wallet", x: 2, y: 0 },
  { code: ":victory:", name: "Victory", x: 0, y: 1 },
  { code: ":trading_tears:", name: "Trading Tears", x: 1, y: 1 },
  { code: ":facepalm:", name: "Facepalm", x: 2, y: 1 },
  { code: ":break_even:", name: "Break Even", x: 0, y: 2 },
  { code: ":patience:", name: "Patience", x: 1, y: 2 },
  { code: ":smart_idea:", name: "Smart Idea", x: 2, y: 2 },
].map((emoji) => ({
  ...emoji,
  sheet: "trader-life.webp",
}));

const EMOJI_PACKS = [
  { name: "Market Madness", emojis: MARKET_MADNESS },
  { name: "Trader Memes", emojis: TRADER_MEMES },
  { name: "Trader Life", emojis: TRADER_LIFE },
];

const emojiMap = new Map<string, MarketEmoji>(
  EMOJI_PACKS.flatMap((pack) =>
    pack.emojis.map((emoji) => [emoji.code, emoji] as const)
  )
);

function EmojiArtwork({
  emoji,
  size = 28,
}: {
  emoji: MarketEmoji;
  size?: number;
}) {
  return (
    <span
      role="img"
      aria-label={emoji.name}
      title={emoji.name}
      className="inline-block shrink-0 align-middle"
      style={{
        width: size,
        height: size,
        backgroundImage:
          `url('/community/emojis/${emoji.sheet}')`,
        backgroundSize: "300% 300%",
        backgroundPosition:
          `${emoji.x * 50}% ${emoji.y * 50}%`,
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}

export function CommunityEmojiText({
  text,
  compact = false,
}: {
  text: string;
  compact?: boolean;
}) {
  const parts = text.split(/(:[a-z][a-z0-9_]*:)/g);

  const emojiCount = parts.filter(
    (part) => emojiMap.has(part)
  ).length;

  const emojiOnly =
    emojiCount > 0 &&
    emojiCount <= 3 &&
    parts.every(
      (part) => !part.trim() || emojiMap.has(part)
    );

  const size = compact ? 18 : emojiOnly ? 52 : 28;

  return (
    <>
      {parts.map((part, index) => {
        const emoji = emojiMap.get(part);

        return emoji ? (
          <EmojiArtwork
            key={index}
            emoji={emoji}
            size={size}
          />
        ) : part;
      })}
    </>
  );
}

export function CommunityEmojiPicker({
  disabled,
  onSelect,
}: {
  disabled: boolean;
  onSelect: (code: string) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activePack, setActivePack] = useState(0);
  const pickerRef = useRef<HTMLDivElement>(null);
  const pickerId = useId();

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !pickerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div ref={pickerRef} className="shrink-0">
      <button
        type="button"
        disabled={disabled}
        title="Trading emojis"
        aria-label="Open trading emojis"
        aria-expanded={open && !disabled}
        aria-controls={pickerId}
        onClick={() => setOpen((previous) => !previous)}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/30 bg-black transition hover:border-cyan-400 disabled:opacity-50 sm:h-12 sm:w-12"
      >
        <svg
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-cyan-400"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M8 14a4 4 0 0 0 8 0" />
          <path d="M9 9h.01M15 9h.01" />
        </svg>
      </button>

      {open && !disabled && (
        <div
          id={pickerId}
          className="absolute bottom-full right-3 z-30 mb-2 w-[224px] max-w-[90vw] rounded-xl border border-cyan-500/30 bg-[#080b12] p-2 shadow-[0_0_24px_rgba(34,211,238,0.15)]"
        >
          <div className="mb-2 flex gap-1">
            {EMOJI_PACKS.map((pack, index) => (
              <button
                key={pack.name}
                type="button"
                aria-pressed={activePack === index}
                onClick={() => setActivePack(index)}
                className={`flex-1 rounded-md px-2 py-2 text-[10px] font-semibold transition ${
                  activePack === index
                    ? "bg-cyan-500/15 text-cyan-400"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {pack.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {EMOJI_PACKS[activePack].emojis.map((emoji) => (
              <button
                key={emoji.code}
                type="button"
                title={emoji.name}
                aria-label={emoji.name}
                onClick={() => {
                  if (onSelect(emoji.code)) {
                    setOpen(false);
                  }
                }}
                className="flex h-14 items-center justify-center rounded-lg transition hover:bg-cyan-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <EmojiArtwork emoji={emoji} size={46} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CommunityEmojiDraft({
  codes,
  onRemove,
  disabled,
}: {
  codes: string[];
  onRemove: (index: number) => void;
  disabled: boolean;
}) {
  if (!codes.length) return null;

  return (
    <div className="flex max-w-[45%] shrink-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
      {codes.map((code, index) => {
        const emoji = emojiMap.get(code);

        if (!emoji) return null;

        return (
          <button
            key={`${code}-${index}`}
            type="button"
            disabled={disabled}
            onClick={() => onRemove(index)}
            title={`Remove ${emoji.name}`}
            aria-label={`Remove ${emoji.name} emoji`}
            className="relative flex h-9 w-10 shrink-0 items-center justify-center rounded-md transition hover:bg-red-500/10 focus-visible:outline focus-visible:outline-cyan-400"
          >
            <EmojiArtwork emoji={emoji} size={30} />

            <span
              aria-hidden="true"
              className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-white"
            >
              &times;
            </span>
          </button>
        );
      })}
    </div>
  );
}
