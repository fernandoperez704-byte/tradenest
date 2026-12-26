"use client";

import { useRef } from "react";
import {
  normalizeGabyActionFeedback,
  type GabyActionFeedback,
} from "./gabyActionFeedback";

export function useGabyActionFeedback(
  userId: string | null | undefined,
  scope: string
) {
  const feedbackRef = useRef<{
    userId: string;
    scope: string;
    feedback: GabyActionFeedback[];
  } | null>(null);

  function getPreviousFeedback(hasConversation: boolean) {
    const saved = feedbackRef.current;

    if (
      !hasConversation ||
      !userId ||
      !saved ||
      saved.userId !== userId ||
      saved.scope !== scope ||
      saved.feedback.length === 0
    ) {
      return undefined;
    }

    return saved.feedback;
  }

  function rememberFeedback(value: unknown) {
    feedbackRef.current = userId
      ? {
          userId,
          scope,
          feedback: normalizeGabyActionFeedback(value),
        }
      : null;
  }

  function appendFeedback(value: GabyActionFeedback) {
    const previous = getPreviousFeedback(true) ?? [];

    rememberFeedback([...previous, value].slice(-8));
  }

  return {
    getPreviousFeedback,
    rememberFeedback,
    appendFeedback,
  };
}
