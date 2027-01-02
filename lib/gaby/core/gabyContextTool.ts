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
      "MARKET_SCAN provides cached Crypto Spot analysis. STOCK_MARKET_SCAN provides cached US Stocks and ETFs analysis from completed trading sessions. Select the relevant market according to the user's request or active market context. Use these categories for broad daily market comparisons instead of retrieving assets individually. Read each row according to its columns and respect coverage, unavailable assets and session dates. Scanner results are not intraday scans or trade recommendations. " +
      "CURRENT_MARKET supplies active-chart market facts, including available direction, structure, moving averages, nearest support and resistance, and completed-candle volatility analysis. " +
      "Select additional relevant categories together when they provide necessary evidence or detail beyond the active-chart facts. " +
      "MARKET_DATA retrieves independent market, asset and timeframe analysis when additional data, independent verification, or other assets and timeframes are needed. Avoid retrieving an equivalent dataset solely to repeat facts already supplied by the active chart. " +
      "When a category contains sharedFieldsFrom and sharedFields, " +
      "read those identical fields from the named source category. " +
      "Referenced fields are available, not missing. " +
      "CURRENT_POSITION includes current simulator holdings and any supplied order preview. " +
      "PORTFOLIO_VALUATION provides calculated position values, gross unrealized P/L, returns, allocated margin and combined account equity using available market reference prices. " +
      "LEARNING_PROGRESS retrieves the user's recorded Basic Academy reading completion and checkpoint status. " +
      "STRUCTURAL_EVIDENCE provides chronological local and major swing highs and lows, exact candle drawing references, and up to 40 recent completed candle closes from the active chart. It supports geometric pattern analysis without full raw candle history. " +
      "ENGINE_PATTERN_ANALYSIS reports the existing simulator pattern engine's heuristic classification for explaining that engine's output, rather than verified chart geometry. " +
      "Retrieve CANDLE_HISTORY when additional OHLC, volume, or historical evidence is necessary and not already represented in the structural evidence. " +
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
              "LEARNING_PROGRESS",
              "CANDLE_HISTORY",
              "STRUCTURAL_EVIDENCE",
              "ENGINE_PATTERN_ANALYSIS",
              "MARKET_DATA",
              "MARKET_SCAN",
              "STOCK_MARKET_SCAN",
              "REJECTION_ANALYSIS",
              "NEAREST_SUPPORT",
              "NEAREST_RESISTANCE",
              "MARKET_DIRECTION",
              "CURRENT_POSITION",
              "PORTFOLIO_VALUATION",
              "LONG_TERM_MEMORY",
              "SAVED_CONVERSATIONS",
              "PERSONALIZED_TRADE_REVIEWS",
              "TRADER_DEVELOPMENT",
            ],
          },
          description:
            "The context categories necessary to answer the question.",
        },
        marketDataRequests: {
          type: "array",
          description:
            "When requesting MARKET_DATA, select up to four relevant datasets. " +
            "Use an empty array when MARKET_DATA is not needed.",
          items: {
            type: "object",
            properties: {
              marketMode: {
                type: "string",
                description:
                  "CURRENT uses the active chart market when available. " +
                  "Without an active chart, it resolves an unambiguous supported Spot or Stock asset. " +
                  "Select an explicit futures market when derivatives are relevant.",
                enum: [
                  "CURRENT",
                  "SPOT",
                  "FUTURES",
                  "COINBASE_FUTURES",
                  "GLOBAL_FUTURES",
                  "STOCKS",
                ],
              },
              symbol: {
                type: ["string", "null"],
                description:
                  "Supported asset symbol, or null for the current chart asset.",
              },
              timeframe: {
                type: "string",
                enum: [
                  "1M", "5M", "15M", "30M", "1H", "2H",
                  "4H", "6H", "1D", "1W", "1MO",
                ],
              },
              candleCount: {
                type: ["integer", "null"],
                description:
                  "Use null by default. The market intelligence engine already analyzes available candle history and returns structured market direction, structure, momentum, RSI, volume, support, resistance, volatility and related analysis. " +
                  "Raw candles are unnecessary for ordinary market analysis and timeframe comparisons. " +
                  "Request the smallest necessary number from 1 to 100 only when individual candle values or historical candle details are needed.",
              },
            },
            required: [
              "marketMode", "symbol", "timeframe", "candleCount",
            ],
            additionalProperties: false,
          },
        },
        engineHighlightPlan: {
          type: "object",
          description:
            "Independently plan useful native chart highlights for the current request, including when the user has not explicitly requested a drawing. " +
            "Use empty targets when no chart action is intended, including text-only conversations or requests not to draw.",
          properties: {
            targets: {
              type: "array",
              items: {
                type: "string",
                enum: ["TRENDLINE", "SUPPORT", "RESISTANCE"],
              },
            },
            index: {
              type: "integer",
              description: "Zero-based level index. Default 0.",
            },
            count: {
              type: "integer",
              description: "Number of levels. Default 1.",
            },
          },
          required: ["targets", "index", "count"],
          additionalProperties: false,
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
      required: ["categories", "recentCandleCount", "recentTradeReviewCount", "recentConversationCount", "engineHighlightPlan", "marketDataRequests"],
      additionalProperties: false,
    },
  },
};

export type GabyContextCategory =
  | "CURRENT_MARKET"
  | "ACTIVE_INFO_PANEL"
  | "DAILY_MARKET_BRIEF"
  | "LEARNING_PROGRESS"
  | "CANDLE_HISTORY"
  | "STRUCTURAL_EVIDENCE"
  | "ENGINE_PATTERN_ANALYSIS"
  | "MARKET_DATA"
  | "MARKET_SCAN"
  | "STOCK_MARKET_SCAN"
  | "REJECTION_ANALYSIS"
  | "NEAREST_SUPPORT"
  | "NEAREST_RESISTANCE"
  | "MARKET_DIRECTION"
  | "CURRENT_POSITION"
  | "PORTFOLIO_VALUATION"
  | "LONG_TERM_MEMORY"
  | "SAVED_CONVERSATIONS"
  | "PERSONALIZED_TRADE_REVIEWS"
  | "TRADER_DEVELOPMENT";

export type GabyAvailableContext = Partial<
  Record<GabyContextCategory, unknown>
>;

const ENGINE_HIGHLIGHT_TARGETS = [
  "TRENDLINE",
  "SUPPORT",
  "RESISTANCE",
] as const;

export type GabyEngineHighlightPlan = {
  action: "SHOW";
  target: "ENGINE_HIGHLIGHTS";
  targets: (typeof ENGINE_HIGHLIGHT_TARGETS)[number][];
  index: number;
  count: number;
};

function normalizeEngineHighlightPlan(
  value: unknown,
  retrievedContext: Record<string, unknown>
): GabyEngineHighlightPlan | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const plan = value as Record<string, unknown>;

  const requestedTargets = plan.targets;
  const index = plan.index;
  const count = plan.count;

  if (
    !Array.isArray(requestedTargets) ||
    requestedTargets.length === 0 ||
    !requestedTargets.every((target) =>
      ENGINE_HIGHLIGHT_TARGETS.some(
        (allowed) => allowed === target
      )
    ) ||
    typeof index !== "number" ||
    !Number.isSafeInteger(index) ||
    index < 0 ||
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 1
  ) {
    return null;
  }

  const targets = ENGINE_HIGHLIGHT_TARGETS.filter(
    (target) => requestedTargets.includes(target)
  );

  const hasContext = (category: string) =>
    retrievedContext[category] != null;

  const supported = targets.every((target) =>
    target === "TRENDLINE"
      ? hasContext("MARKET_DIRECTION") ||
        hasContext("CURRENT_MARKET")
      : target === "SUPPORT"
        ? hasContext("NEAREST_SUPPORT") ||
          hasContext("CURRENT_MARKET")
        : hasContext("NEAREST_RESISTANCE") ||
          hasContext("CURRENT_MARKET")
  );

  if (!supported) return null;

  return {
    action: "SHOW",
    target: "ENGINE_HIGHLIGHTS",
    targets,
    index,
    count,
  };
}

export function deferGabyContext<T>(
  load: () => Promise<T>
): () => Promise<T> {
  let pending: Promise<T> | undefined;

  return () => {
    pending ??= Promise.resolve().then(load);
    return pending;
  };
}

function compactMarketContext(
  result: Record<string, unknown>
): Record<string, unknown> {
  const currentMarket = result.CURRENT_MARKET;

  if (
    !currentMarket ||
    typeof currentMarket !== "object" ||
    Array.isArray(currentMarket)
  ) {
    return result;
  }

  const primary = currentMarket as Record<string, unknown>;

  const commonFields = [
    "marketMode",
    "selectedCoin",
    "selectedTimeframe",
    "currentPrice",
    "quoteCurrency",
  ];

  const overlappingFields: Record<string, string[]> = {
    MARKET_DIRECTION: [
      ...commonFields,
      "marketDirection",
      "structure",
      "detectedTrendline",
      "ma7",
      "ma25",
      "ma99",
    ],
    NEAREST_SUPPORT: [
      ...commonFields,
      "nearestSupport",
    ],
    NEAREST_RESISTANCE: [
      ...commonFields,
      "nearestResistance",
    ],
    CANDLE_HISTORY: commonFields,
    REJECTION_ANALYSIS: commonFields,
  };

  let compacted = result;

  for (const [category, fields] of Object.entries(
    overlappingFields
  )) {
    const original = result[category];

    if (
      !original ||
      typeof original !== "object" ||
      Array.isArray(original)
    ) {
      continue;
    }

    const originalFields = original as Record<string, unknown>;

    if (
      "sharedFieldsFrom" in originalFields ||
      "sharedFields" in originalFields
    ) {
      continue;
    }

    const sharedFields = fields.filter((field) =>
      Object.prototype.hasOwnProperty.call(primary, field) &&
      Object.prototype.hasOwnProperty.call(originalFields, field) &&
      primary[field] !== undefined &&
      originalFields[field] !== undefined &&
      JSON.stringify(primary[field]) ===
        JSON.stringify(originalFields[field])
    );

    if (sharedFields.length === 0) continue;

    const candidate = {
      ...originalFields,
    };

    for (const field of sharedFields) {
      delete candidate[field];
    }

    candidate.sharedFieldsFrom = "CURRENT_MARKET";
    candidate.sharedFields = sharedFields;

    // Never replace data with a reference that takes more space.
    if (
      JSON.stringify(candidate).length >=
      JSON.stringify(original).length
    ) {
      continue;
    }

    if (compacted === result) {
      compacted = { ...result };
    }

    compacted[category] = candidate;
  }

  return compacted;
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
                    : category === "MARKET_DATA"
                      ? context(args.marketDataRequests)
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

    const plannedEngineHighlightCommand =
      normalizeEngineHighlightPlan(
        args.engineHighlightPlan,
        result
      );

    const responseMetadata = {
      ...(plannedEngineHighlightCommand
        ? { plannedEngineHighlightCommand }
        : {}),
      ...(Object.keys(contextStatus).length
        ? { contextStatus }
        : {}),
    };

    const originalResponse = JSON.stringify({
      ...result,
      ...responseMetadata,
    });

    const compactedResult = compactMarketContext(result);

    const response =
      compactedResult === result
        ? originalResponse
        : JSON.stringify({
            ...compactedResult,
            ...responseMetadata,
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
      plannedEngineHighlightCommand,
      originalRetrievedCharacters: originalResponse.length,
      retrievedCharacters: response.length,
      savedCharacters: originalResponse.length - response.length,
    });

    return response;
  } catch {
    return JSON.stringify({
      error: "Unable to retrieve requested context.",
    });
  }
}