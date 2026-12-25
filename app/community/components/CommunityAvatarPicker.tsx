"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import CommunityAvatar from "./CommunityAvatar";

const AVATARS = [
  { id: "bull", name: "The Bull" },
  { id: "bear", name: "The Bear" },
  { id: "whale", name: "The Whale" },
  { id: "king", name: "The King" },
  { id: "diamond-hands", name: "Diamond Hands" },
  { id: "strategist", name: "The Strategist" },
] as const;

const FOUNDER_AVATAR = {
  id: "founder",
  name: "TradeNestX Founder",
} as const;

type AvatarId =
  | (typeof AVATARS)[number]["id"]
  | typeof FOUNDER_AVATAR.id;

type FounderAvatar = {
  ownerId: string;
  blob: Blob;
  url: string;
};

export default function CommunityAvatarPicker() {
  const { user, isLoaded } = useUser();

  const savingRef = useRef(false);

  const [selected, setSelected] =
    useState<AvatarId | null>(null);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [founderAvatar, setFounderAvatar] =
    useState<FounderAvatar | null>(null);

  const profileUserId = user?.id;

  useEffect(() => {
    const ownerId = profileUserId;

    if (!ownerId) return;

    const controller = new AbortController();
    let previewUrl: string | null = null;

    async function loadFounderAvatar() {
      try {
        const response = await fetch(
          "/api/community/founder-avatar",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) return;

        const blob = await response.blob();

        if (
          controller.signal.aborted ||
          blob.type !== "image/png" ||
          blob.size === 0 ||
          blob.size > 1024 * 1024
        ) {
          return;
        }

        previewUrl = URL.createObjectURL(blob);

        setFounderAvatar({
          ownerId: ownerId!,
          blob,
          url: previewUrl,
        });
      } catch {
        // Founder artwork is optional.
      }
    }

    void loadFounderAvatar();

    return () => {
      controller.abort();

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [profileUserId]);

  const activeFounderAvatar =
    founderAvatar?.ownerId === profileUserId
      ? founderAvatar
      : null;

  const avatarOptions = activeFounderAvatar
    ? [...AVATARS, FOUNDER_AVATAR]
    : AVATARS;

  if (!isLoaded || !user) return null;

  async function saveAvatar() {
    if (!user || !selected || savingRef.current) return;

    const avatar = avatarOptions.find(
      (item) => item.id === selected
    );

    if (!avatar) return;

    savingRef.current = true;
    setSaving(true);
    setMessage("");

    let uploaded = false;

    try {
      let blob: Blob;

      if (avatar.id === "founder") {
        if (!activeFounderAvatar) {
          throw new Error("Founder avatar unavailable");
        }

        blob = activeFounderAvatar.blob;
      } else {
        const response = await fetch(
          `/community/avatars/${avatar.id}.png`
        );

        if (!response.ok) {
          throw new Error("Avatar unavailable");
        }

        blob = await response.blob();
      }

      if (
        blob.type !== "image/png" ||
        blob.size === 0 ||
        blob.size > 1024 * 1024
      ) {
        throw new Error("Invalid avatar image");
      }

      await user.setProfileImage({
        file: new File(
          [blob],
          `${avatar.id}.png`,
          { type: "image/png" }
        ),
      });

      uploaded = true;

      await user.reload();

      setSelected(null);
      setMessage("Avatar saved.");
    } catch {
      if (uploaded) {
        setSelected(null);
        setMessage(
          "Avatar saved. Your session may need a moment to refresh."
        );
      } else {
        setMessage("Unable to save your avatar. Please try again.");
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mt-12 rounded-xl border border-zinc-800 bg-[#080b12] p-4 text-white">
      <div className="flex items-center gap-3">
        <CommunityAvatar
          name={user.username || "Member"}
          imageUrl={user.hasImage ? user.imageUrl : null}
        />

        <div className="min-w-0">
          <p className="text-xs text-zinc-400">
            Current profile
          </p>

          <p className="break-all text-sm font-semibold">
            {user.username || "Member"}
          </p>
        </div>

      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {avatarOptions.map((avatar) => (
          <button
            key={avatar.id}
            type="button"
            disabled={saving}
            aria-pressed={selected === avatar.id}
            onClick={() => {
              setSelected(avatar.id);
              setMessage("");
            }}
            className={`flex min-w-0 flex-col items-center gap-2 rounded-lg border p-2 transition-colors ${avatar.id === "founder" ? "col-span-3" : ""} ${
              selected === avatar.id
                ? "border-cyan-400 bg-cyan-500/10"
                : "border-zinc-800 hover:border-cyan-500/40"
            }`}
          >
            <img
              src={avatar.id === "founder" ? activeFounderAvatar?.url : `/community/avatars/${avatar.id}.png`}
              alt=""
              className="aspect-square w-full max-w-[90px] rounded-full object-cover"
            />

            <span className="text-center text-[11px] font-semibold">
              {avatar.name}
            </span>
          </button>
        ))}
      </div>

      <p className="mt-4 text-xs text-zinc-400">
        Your selected avatar becomes your account profile picture.
      </p>

      {message && (
        <p role="status" className="mt-2 text-xs text-cyan-300">
          {message}
        </p>
      )}

      <button
        type="button"
        disabled={!selected || saving}
        onClick={() => void saveAvatar()}
        className="mt-4 min-h-11 w-full rounded-lg bg-cyan-500 text-sm font-bold text-black transition hover:bg-cyan-400 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Avatar"}
      </button>
    </div>
  );
}