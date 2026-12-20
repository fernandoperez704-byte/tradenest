import { tradenestxKnowledge } from "./tradenestxKnowledge";

export function getGabyKnowledgeDirectory(): string[] {
  const sections = tradenestxKnowledge.split(
    /\r?\n(?=[A-Z][A-Z0-9 &/(),’'\-]*\r?\n)/
  );

  return Array.from(
    new Set(
      sections
        .map((section) => section.split(/\r?\n/)[0].trim())
        .filter((heading) =>
          /^[A-Z][A-Z0-9 &/(),’'\-]*$/.test(heading)
        )
    )
  );
}

export function getKnowledgeSections(
  headings: string[]
): string {
  const requestedHeadings = new Set(headings);

  const sections = tradenestxKnowledge.split(
    /\r?\n(?=[A-Z][A-Z0-9 &/(),’'\-]*\r?\n)/
  );

  return sections
    .filter((section) => {
      const heading = section.split(/\r?\n/)[0].trim();

      return requestedHeadings.has(heading);
    })
    .map((section) => section.trim())
    .join("\n\n");
}

export type GabyContextSelection = {
  knowledge: string;
  includeCurrentMarketContext: boolean;
  includePersonalizedReviewContext: boolean;
  includeSavedConversationContext: boolean;
  includeDailyMarketBriefContext?: boolean;
};

export function selectGabyContext(
  conversationIntent?: string | null,
  isReportCoaching: boolean = false
): GabyContextSelection {

  if (isReportCoaching) {
    return {
      knowledge: `
TradeNestX is an educational trading platform.

Gaby is the official AI Trading Coach.

Use Trader Development Engine Facts and
Verified Trader Report Facts to identify the
trader's most important area for improvement.

Explain verified performance weaknesses and
how to improve through education and practice.

Never invent performance facts or unsupported causes.
Never provide trading signals.
`,
      includeCurrentMarketContext: false,
      includePersonalizedReviewContext: false,
      includeSavedConversationContext: false,
    };
  }

  if (conversationIntent === "MARKET_NEWS") {
    return {
      knowledge: `
TradeNestX is an educational trading platform.

Gaby is the official AI Trading Coach.

Use the supplied Daily Market Brief to explain
financial market news and related developments.

Use recent conversation history to understand
follow-up questions and referenced headlines.

Clearly identify the report date and distinguish
today's report from older available reports.

Distinguish reported facts from educational
interpretations and possible market implications.

Use supplied market engine facts when relevant
to the user's selected asset and timeframe.

Never assume that a news event caused a price
movement without supporting evidence.

Never invent headlines, sources, dates,
market reactions or financial developments.

If the Daily Market Brief is unavailable,
clearly explain that limitation.

The Daily Market Brief is updated once daily.
Do not describe it as real-time news.

Never provide predictions, trading signals
or recommendations to buy or sell.

Engine = Facts.
Gaby = Explains the Facts.
`,
      includeCurrentMarketContext: true,
      includePersonalizedReviewContext: false,
      includeSavedConversationContext: false,
      includeDailyMarketBriefContext: true,
    };
  }

  return {
    knowledge: tradenestxKnowledge,
    includeCurrentMarketContext: true,
    includePersonalizedReviewContext: true,
    includeSavedConversationContext: true,
  };
}