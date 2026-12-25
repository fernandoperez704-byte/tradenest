"use client";

import { useState } from "react";

export default function CommunityAvatar({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl?: string | null;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const initials =
    Array.from(name.trim()).slice(0, 2).join("").toUpperCase() || "?";

  let safeUrl: string | null = null;

  if (imageUrl) {
    try {
      const url = new URL(imageUrl);

      if (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        !url.port &&
        (
          url.hostname === "img.clerk.com" ||
          url.hostname === "images.clerk.dev"
        )
      ) {
        safeUrl = url.href;
      }
    } catch {
      // Display initials if the picture is invalid.
    }
  }

  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-cyan-500/25 bg-cyan-950/40 text-xs font-bold text-cyan-300"
    >
      {initials}

      {safeUrl && failedUrl !== safeUrl && (
        <img
          src={safeUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(safeUrl)}
          className="absolute inset-0 h-full w-full bg-zinc-900 object-cover"
        />
      )}
    </span>
  );
}