import type OpenAI from "openai";

export const gabyContextTool: OpenAI.ChatCompletionFunctionTool = {
  type: "function",
  function: {
    name: "get_relevant_context",
    description:
      "Retrieve additional TradeNestX context when needed. " +
      "Independently determine which information is necessary " +
      "to answer the user's question accurately. " +
      "Request only relevant context categories. " +
      "General trading education may not require additional context.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        categories: {
          type: "array",
          items: {
            type: "string",
            enum: [
              "CURRENT_MARKET",
              "DAILY_MARKET_BRIEF",
              "CANDLE_HISTORY",
              "REJECTION_ANALYSIS",
              "NEAREST_SUPPORT",
              "NEAREST_RESISTANCE",
              "MARKET_DIRECTION",
              "CURRENT_POSITION",
              "LONG_TERM_MEMORY",
              "SAVED_CONVERSATIONS",
              "PERSONALIZED_TRADE_REVIEWS",
              "TRADER_DEVELOPMENT",
            ],
          },
          description:
            "The context categories necessary to answer the question.",
        },
      },
      required: ["categories"],
      additionalProperties: false,
    },
  },
};

export type GabyContextCategory =
  | "CURRENT_MARKET"
  | "DAILY_MARKET_BRIEF"
  | "CANDLE_HISTORY"
  | "REJECTION_ANALYSIS"
  | "NEAREST_SUPPORT"
  | "NEAREST_RESISTANCE"
  | "MARKET_DIRECTION"
  | "CURRENT_POSITION"
  | "LONG_TERM_MEMORY"
  | "SAVED_CONVERSATIONS"
  | "PERSONALIZED_TRADE_REVIEWS"
  | "TRADER_DEVELOPMENT";

export type GabyAvailableContext = Partial<
  Record<GabyContextCategory, unknown>
>;

export function deferGabyContext<T>(
  load: () => Promise<T>
): () => Promise<T> {
  let pending: Promise<T> | undefined;

  return () => {
    pending ??= Promise.resolve().then(load);
    return pending;
  };
}

export async function executeGabyContextTool(
  argumentsJson: string,
  availableContext: GabyAvailableContext
): Promise<string> {
  try {
    const args = JSON.parse(argumentsJson);

    if (
      !Array.isArray(args?.categories) ||
      !args.categories.every(
        (category: unknown) => typeof category === "string"
      )
    ) {
      return JSON.stringify({
        error: "Invalid context request.",
      });
    }

    const requestedCategories = Array.from(
      new Set<string>(args.categories)
    );

    const result: Record<string, unknown> = {};

    await Promise.all(
      requestedCategories.map(async (category) => {
        if (
          !Object.prototype.hasOwnProperty.call(
            availableContext,
            category
          )
        ) {
          return;
        }

        const context =
          availableContext[category as GabyContextCategory];

        try {
          result[category] =
            typeof context === "function"
              ? (await context()) ?? null
              : context ?? null;
        } catch (error) {
          console.error(
            "[Gaby Context Retrieval Failed]",
            category,
            error
          );

          result[category] = null;
        }
      })
    );

    const response = JSON.stringify(result);

    console.log("[Gaby Context Retrieval]", {
      requestedCategories,
      retrievedCategories: Object.keys(result),
      retrievedCharacters: response.length,
    });

    return response;
  } catch {
    return JSON.stringify({
      error: "Unable to retrieve requested context.",
    });
  }
}