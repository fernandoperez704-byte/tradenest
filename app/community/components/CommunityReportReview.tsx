"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Review = {
  action: "DISMISS" | "REMOVE_MESSAGE" | "RESTRICT_USER";
  reason: string;
};

const ACTION_LABELS = {
  DISMISS: "Dismiss report",
  REMOVE_MESSAGE: "Remove message",
  RESTRICT_USER: "Restrict user",
};

export default function CommunityReportReview({
  reportId,
  initialReview = null,
  initialRejected = false,
  initialProcessing = false,
}: {
  reportId: string;
  initialReview?: Review | null;
  initialRejected?: boolean;
  initialProcessing?: boolean;
}) {
  const [review, setReview] = useState<Review | null>(
    initialReview
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [decision, setDecision] = useState<
    "APPROVE" | "REJECT" | "MANUAL" | "RETRY" | null
  >(null);
  const [resolution, setResolution] = useState<
    "resolved" | "rejected" | null
  >(initialRejected ? "rejected" : null);

  const decidingRef = useRef(false);
  const router = useRouter();

  async function handleDecision(
    selectedDecision: "APPROVE" | "REJECT" | "MANUAL" | "RETRY",
    manualAction?: Review["action"]
  ) {
    if (decidingRef.current || resolution === "resolved") {
      return;
    }

    if (selectedDecision === "RETRY") {
      if (!initialProcessing) return;
    } else if (
      initialProcessing ||
      !review ||
      (
        selectedDecision === "MANUAL"
          ? resolution !== "rejected" || !manualAction
          : resolution !== null
      )
    ) {
      return;
    }

    decidingRef.current = true;
    setDecision(selectedDecision);
    setError("");

    try {
      const response = await fetch(
        "/api/community/reports/resolve",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reportId,
            decision: selectedDecision,
            manualAction,
          }),
        }
      );

      const data = await response.json();

      if (
        !response.ok ||
        !data.success ||
        !["resolved", "rejected"].includes(data.status)
      ) {
        throw new Error(
          data.error || "Unable to resolve report."
        );
      }

      setResolution(data.status);

      if (data.status === "resolved") {
        router.refresh();
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to resolve report."
      );
    } finally {
      decidingRef.current = false;
      setDecision(null);
    }
  }

  async function handleReview() {
    if (loading || review) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/community/reports/review",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reportId }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success || !data.review) {
        throw new Error(
          data.error || "Unable to review report."
        );
      }

      setReview(data.review);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to review report."
      );
    } finally {
      setLoading(false);
    }
  }

  if (initialProcessing) {
    return (
      <div className="mt-4 space-y-2 border-t border-zinc-800 pt-4">
        <p className="text-xs text-zinc-400">
          Approved message removal awaiting completion.
        </p>

        <button
          type="button"
          onClick={() => handleDecision("RETRY")}
          disabled={decision !== null || resolution === "resolved"}
          className="rounded-lg border border-cyan-500/30 px-4 py-2 text-xs font-semibold text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-50"
        >
          {resolution === "resolved"
            ? "Resolved"
            : decision === "RETRY"
              ? "Removing..."
              : "Retry Removal"}
        </button>

        {error && (
          <p className="text-xs text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-4 border-t border-zinc-800 pt-4">
      {!review && (
        <button
          type="button"
          onClick={handleReview}
          disabled={loading}
          className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
        >
          {loading ? "Gaby is reviewing..." : "Ask Gaby to review"}
        </button>
      )}

      {error && (
        <p className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}

      {review && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-cyan-400">
            Gaby's recommendation
          </p>

          <p className="text-sm font-semibold text-white">
            {ACTION_LABELS[review.action]}
          </p>

          <p className="text-sm text-zinc-400">
            {review.reason}
          </p>

          {!resolution && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDecision("APPROVE")}
                disabled={decision !== null}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
              >
                {decision === "APPROVE"
                  ? "Approving..."
                  : "Approve"}
              </button>

              <button
                type="button"
                onClick={() => handleDecision("REJECT")}
                disabled={decision !== null}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-500 hover:text-white disabled:opacity-50"
              >
                {decision === "REJECT"
                  ? "Rejecting..."
                  : "Reject"}
              </button>
            </div>
          )}

          {resolution === "resolved" && (
            <p className="text-xs font-semibold text-green-400">
              Report resolved.
            </p>
          )}

          {resolution === "rejected" && (
            <div className="space-y-3 pt-2">
              <p className="text-xs text-zinc-400">
                Recommendation rejected. Choose an action.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  Object.keys(ACTION_LABELS) as Review["action"][]
                ).map((action) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() =>
                      handleDecision("MANUAL", action)
                    }
                    disabled={decision !== null}
                    className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-400 disabled:opacity-50"
                  >
                    {ACTION_LABELS[action]}
                  </button>
                ))}
              </div>

              {decision === "MANUAL" && (
                <p className="text-xs text-zinc-500">
                  Applying moderation decision...
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}