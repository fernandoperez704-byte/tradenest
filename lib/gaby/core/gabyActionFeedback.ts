export type GabyActionFeedback = {
  capability: "CHART" | "INFO_PANEL" | "MEMORY" | "THEME";
  action: string;
  status:
    | "VALIDATED"
    | "REJECTED"
    | "COMMITTED"
    | "NOT_APPLIED"
    | "UNAVAILABLE"
    | "FAILED"
    | "SYSTEM_REQUESTED"
    | "DISPATCHED"
    | "SKIPPED"
    | "DEFERRED";
  reason?:
    | "CHART_CHANGED"
    | "HANDLER_UNAVAILABLE"
    | "REPORT_UNAVAILABLE"
    | "REVIEW_UNAVAILABLE"
    | "WAITING_FOR_USER";
  requestedCount?: number;
  validatedCount?: number;
};

export function getGabyRequestedAction(
  value: unknown
): string | null {
  if (value == null) return null;

  if (typeof value !== "object" || Array.isArray(value)) {
    return "UNKNOWN";
  }

  const action = (value as Record<string, unknown>).action;

  if (action === "NONE") return null;

  return typeof action === "string" &&
    /^[A-Z][A-Z_]{0,23}$/.test(action)
    ? action
    : "UNKNOWN";
}

export function getGabyDrawingCount(
  value: unknown
): number | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  return "drawings" in value && Array.isArray(value.drawings)
    ? value.drawings.length
    : undefined;
}

export function normalizeGabyActionFeedback(
  value: unknown
): GabyActionFeedback[] {
  if (!Array.isArray(value)) return [];

  const capabilities: GabyActionFeedback["capability"][] = [
    "CHART",
    "INFO_PANEL",
    "MEMORY",
    "THEME",
  ];

  const statuses: GabyActionFeedback["status"][] = [
    "VALIDATED",
    "REJECTED",
    "COMMITTED",
    "NOT_APPLIED",
    "UNAVAILABLE",
    "FAILED",
    "SYSTEM_REQUESTED",
    "DISPATCHED",
    "SKIPPED",
    "DEFERRED",
  ];

  const reasons: NonNullable<GabyActionFeedback["reason"]>[] = [
    "CHART_CHANGED",
    "HANDLER_UNAVAILABLE",
    "REPORT_UNAVAILABLE",
    "REVIEW_UNAVAILABLE",
    "WAITING_FOR_USER",
  ];

  return value.slice(0, 8).flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return [];
    }

    const capability = capabilities.find(
      (item) => item === entry.capability
    );

    const status = statuses.find(
      (item) => item === entry.status
    );

    const action = entry.action;

    if (
      !capability ||
      !status ||
      typeof action !== "string" ||
      !/^[A-Z][A-Z_]{0,23}$/.test(action)
    ) {
      return [];
    }

    const feedback: GabyActionFeedback = {
      capability,
      action,
      status,
    };

    const reason = reasons.find(
      (item) => item === entry.reason
    );

    if (reason) feedback.reason = reason;

    for (const key of ["requestedCount", "validatedCount"] as const) {
      const count = entry[key];

      if (
        typeof count === "number" &&
        Number.isSafeInteger(count) &&
        count >= 0 &&
        count <= 1000
      ) {
        feedback[key] = count;
      }
    }

    return [feedback];
  });
}
