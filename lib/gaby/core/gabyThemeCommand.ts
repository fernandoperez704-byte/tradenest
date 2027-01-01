export type GabyThemeCommand = {
  action: "SET";
  theme: "classic" | "black";
};

export function validateGabyThemeCommand(
  value: unknown
): GabyThemeCommand | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const command = value as Record<string, unknown>;

  if (
    command.action !== "SET" ||
    (command.theme !== "classic" && command.theme !== "black")
  ) {
    return null;
  }

  return {
    action: "SET",
    theme: command.theme,
  };
}
