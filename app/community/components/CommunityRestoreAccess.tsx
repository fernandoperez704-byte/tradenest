"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CommunityRestoreAccess({
  userId,
}: {
  userId: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleRestore() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/community/moderation/restore",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to restore access."
        );
      }

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to restore access."
      );
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleRestore}
        disabled={loading}
        className="rounded-lg border border-cyan-500/30 px-3 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:bg-cyan-500/10 disabled:opacity-50"
      >
        {loading ? "Restoring..." : "Restore Access"}
      </button>

      {error && (
        <p className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}