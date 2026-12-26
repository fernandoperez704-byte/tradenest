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
              "ACTIVE_INFO_PANEL",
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
        recentConversationCount: {
          type: ["integer", "null"],
          description:
            "When requesting SAVED_CONVERSATIONS, select how many recent saved question-answer exchanges are necessary. " +
            "Request 1 for the most recent exchange, or more when broader historical context is needed, up to 50. " +
            "Use null when SAVED_CONVERSATIONS is not requested.",
        },
        recentTradeReviewCount: {
          type: ["integer", "null"],
          description:
            "When requesting PERSONALIZED_TRADE_REVIEWS, select the number of recent completed trades necessary for the question. " +
            "Request 1 for the latest completed trade, or more when comparison is necessary, up to 20. " +
            "Use TRADER_DEVELOPMENT for overall historical performance and development statistics. " +
            "Use null when PERSONALIZED_TRADE_REVIEWS is not requested.",
        },
        recentCandleCount: {
          type: ["integer", "null"],
          description:
            "When requesting CANDLE_HISTORY, specify the number of recent candles actually needed. " +
            "For completed candles, request one additional candle because the latest candle may still be forming. " +
            "Use null when all supplied chart candles are genuinely necessary or CANDLE_HISTORY is not requested. Supplied history may not include the entire chart history.",
        },
      },
      required: ["categories", "recentCandleCount", "recentTradeReviewCount", "recentConversationCount"],
      additionalProperties: false,
    },
  },
};

export type GabyContextCategory =
  | "CURRENT_MARKET"
  | "ACTIVE_INFO_PANEL"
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

    const recentCandleCount = args.recentCandleCount ?? null;

    if (
      recentCandleCount !== null &&
      (
        typeof recentCandleCount !== "number" ||
        !Number.isSafeInteger(recentCandleCount) ||
        recentCandleCount < 1
      )
    ) {
      return JSON.stringify({
        error: "Invalid recent candle count.",
      });
    }

    const recentTradeReviewCount =
      args.recentTradeReviewCount ?? null;

    if (
      recentTradeReviewCount !== null &&
      (
        typeof recentTradeReviewCount !== "number" ||
        !Number.isSafeInteger(recentTradeReviewCount) ||
        recentTradeReviewCount < 1
      )
    ) {
      return JSON.stringify({
        error: "Invalid recent trade review count.",
      });
    }

    const recentConversationCount =
      args.recentConversationCount ?? null;

    if (
      recentConversationCount !== null &&
      (
        typeof recentConversationCount !== "number" ||
        !Number.isSafeInteger(recentConversationCount) ||
        recentConversationCount < 1
      )
    ) {
      return JSON.stringify({
        error: "Invalid recent conversation count.",
      });
    }

    const conversationLimit = Math.min(
      recentConversationCount ?? 10,
      50
    );

    const result: Record<string, unknown> = {};

    const notConnected = new Set<string>();
    const unavailable = new Set<string>();
    const failed = new Set<string>();
    const partial = new Set<string>();

    await Promise.all(
      requestedCategories.map(async (category) => {
        if (
          !Object.prototype.hasOwnProperty.call(
            availableContext,
            category
          )
        ) {
          notConnected.add(category);
          return;
        }

        const context =
          availableContext[category as GabyContextCategory];

        try {
          const resolvedContext =
            typeof context === "function"
              ? (await (
                  category === "SAVED_CONVERSATIONS"
                    ? context(conversationLimit)
                    : context()
                )) ?? null
              : context ?? null;

          if (resolvedContext === null) {
            unavailable.add(category);
            result[category] = null;
            return;
          }

          if (
            category === "PERSONALIZED_TRADE_REVIEWS" &&
            resolvedContext &&
            typeof resolvedContext === "object" &&
            "recentReviews" in resolvedContext &&
            Array.isArray(resolvedContext.recentReviews)
          ) {
            const recentReviews = resolvedContext.recentReviews;

            const selectedReviews = recentReviews.slice(
              0,
              Math.min(recentTradeReviewCount ?? 1, 20)
            );

            if (selectedReviews.length === 0) {
              unavailable.add(category);
            } else if (
              selectedReviews.length < (recentTradeReviewCount ?? 1)
            ) {
              partial.add(category);
            }

            result[category] = {
              ...resolvedContext,
              recentReviews: selectedReviews,
              reviewOrder: "newest_first",
              availableRecentReviewCount: recentReviews.length,
              returnedReviewCount: selectedReviews.length,
            };
          } else if (
            category === "CANDLE_HISTORY" &&
            resolvedContext &&
            typeof resolvedContext === "object" &&
            "history" in resolvedContext &&
            Array.isArray(resolvedContext.history)
          ) {
            const history = resolvedContext.history;

            const selectedHistory =
              recentCandleCount === null
                ? history
                : history.slice(-recentCandleCount);

            if (selectedHistory.length === 0) {
              unavailable.add(category);
            } else if (
              recentCandleCount !== null &&
              selectedHistory.length < recentCandleCount
            ) {
              partial.add(category);
            }

            result[category] = {
              ...resolvedContext,
              history: selectedHistory,
              historyScope: "supplied_chart_history",
              availableCandleCount: history.length,
              returnedCandleCount: selectedHistory.length,
            };
          } else {
            result[category] = resolvedContext;
          }
        } catch (error) {
          console.error(
            "[Gaby Context Retrieval Failed]",
            category,
            error
          );

          failed.add(category);
          result[category] = null;
        }
      })
    );

    const contextStatus = {
      ...(notConnected.size
        ? { notConnected: requestedCategories.filter((item) => notConnected.has(item)) }
        : {}),
      ...(unavailable.size
        ? { unavailable: requestedCategories.filter((item) => unavailable.has(item)) }
        : {}),
      ...(failed.size
        ? { failed: requestedCategories.filter((item) => failed.has(item)) }
        : {}),
      ...(partial.size
        ? { partial: requestedCategories.filter((item) => partial.has(item)) }
        : {}),
    };

    const response = JSON.stringify({
      ...result,
      ...(Object.keys(contextStatus).length
        ? { contextStatus }
        : {}),
    });

    console.log("[Gaby Context Retrieval]", {
      requestedCategories,
      recentCandleCount,
      recentTradeReviewCount,
      recentConversationCount,
      conversationLimit: requestedCategories.includes("SAVED_CONVERSATIONS")
        ? conversationLimit
        : null,
      retrievedCategories: Object.keys(result).filter(
        (category) => result[category] !== null && !unavailable.has(category)
      ),
      contextStatus,
      retrievedCharacters: response.length,
    });

    return response;
  } catch {
    return JSON.stringify({
      error: "Unable to retrieve requested context.",
    });
  }
}