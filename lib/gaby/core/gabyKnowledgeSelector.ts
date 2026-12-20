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
export function selectGabyKnowledge(
  question: string,
  conversationIntent?: string | null
): string {
  const text = question
    .trim()
    .toLowerCase()
    .replace(/^["“”'‘’]+|["“”'‘’]+$/g, "")
    .trim();

  console.log("[Gaby Knowledge Selector]", {
    question,
    text,
    conversationIntent,
  });

  const isBasicEducationQuestion =
    conversationIntent === "EDUCATION" &&
    /^(what is|what are|what does|define)\s+(rsi|macd|vwap|bollinger bands)\??$/.test(text);

  if (isBasicEducationQuestion) {
    return `
TradeNestX is an educational trading platform.

Gaby is the official AI Trading Coach.

Technical indicators are educational tools,
not automatic trading signals.

Explain the requested concept, its purpose,
how traders interpret it, and its limitations.
`;
  }

  return tradenestxKnowledge;
}

export type GabyContextSelection = {
  knowledge: string;
  includeCurrentMarketContext: boolean;
  includePersonalizedReviewContext: boolean;
  includeSavedConversationContext: boolean;
  includeDailyMarketBriefContext?: boolean;
};

export function selectGabyContext(
  question: string,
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

  if (process.env.GABY_INDEPENDENT_KNOWLEDGE === "true") {
    return {
      knowledge: tradenestxKnowledge,
      includeCurrentMarketContext: true,
      includePersonalizedReviewContext: true,
      includeSavedConversationContext: true,
    };
  }

  const knowledge = selectGabyKnowledge(
    question,
    conversationIntent
  );


  const text = question
    .trim()
    .toLowerCase()
    .replace(/^["“”'‘’]+|["“”'‘’]+$/g, "")
    .trim();

  const isCurrentIndicatorQuestion =
    conversationIntent === "EDUCATION" &&
    /^(what is|what are)\s+(the\s+)?current\s+(rsi|volume|momentum|moving averages?|ma\s?(7|25|99))\??$/.test(text);

  if (isCurrentIndicatorQuestion) {
    return {
      knowledge: `
TradeNestX is an educational trading platform.

Gaby is the official AI Trading Coach.

Use supplied TradeNestX engine facts to explain
the requested current market indicator.

Never invent indicator values or market conditions.
Mention the selected coin and timeframe.
Explain indicators educationally, not as trading signals.
`,
      includeCurrentMarketContext: true,
      includePersonalizedReviewContext: false,
      includeSavedConversationContext: false,
    };
  }

  const isMemoryRecallQuestion =
    /^(what did we (discuss|talk about|cover|learn)( (in|during) (our )?(previous|past|earlier|last) conversations?)?|what do you remember about me|what have we (discussed|learned|covered)( before| so far)?)\??$/.test(text);

  if (isMemoryRecallQuestion) {
    return {
      knowledge: `
TradeNestX is an educational trading platform.

Gaby is the official AI Trading Coach.

Use saved conversations, recent conversation history,
and long-term memory to answer the user's question.

Never invent previous discussions or personal information.
If requested information is unavailable, say so clearly.
`,
      includeCurrentMarketContext: false,
      includePersonalizedReviewContext: false,
      includeSavedConversationContext: true,
    };
  }

  const isPersonalizedPerformanceQuestion =
    conversationIntent === "PERSONALIZED_COACHING" &&
    /^(why am i|why do i|why have i|why did i)\b/.test(text) &&
    /\b(losing|lose|lost|winning|win|won|struggling)\b/.test(text) &&
    /\b(trade|trades|trading)\b/.test(text) &&
    !/\b(current|currently|today|right now|this chart|this position|previous conversation|last conversation|we discussed|you said)\b/.test(text);

  if (isPersonalizedPerformanceQuestion) {
    return {
      knowledge: `
TradeNestX is an educational trading platform.

Gaby is the official AI Trading Coach.

Use deterministic personalized trade review facts
and trader development data to explain performance.

Respect the specific subset of trades described
by the user.

Distinguish verified personal trading weaknesses
from general trading education.

Never invent trade facts or unsupported causes.
If matching review data is insufficient, say so.

Focus on education, discipline, execution quality,
risk management, and trader development.

Never provide trading signals.
`,
      includeCurrentMarketContext: false,
      includePersonalizedReviewContext: true,
      includeSavedConversationContext: false,
    };
  }

  const educationalTopics = [
    {
      pattern: /^fibonacci retracement$/,
      headings: ["ADVANCED FIBONACCI RETRACEMENT EDUCATION"],
    },
    {
      pattern: /^trend lines?$/,
      headings: ["ADVANCED TREND LINES EDUCATION"],
    },
    {
      pattern: /^market corrections?$/,
      headings: ["ADVANCED MARKET CORRECTIONS EDUCATION"],
    },
    {
      pattern: /^blockchain( technology)?$/,
      headings: ["BLOCKCHAIN TECHNOLOGY EDUCATION"],
    },
    {
      pattern: /^stablecoins?$/,
      headings: ["STABLECOINS EDUCATION"],
    },
    {
      pattern: /^(cryptocurrency|crypto) wallets?$/,
      headings: ["CRYPTOCURRENCY WALLETS EDUCATION"],
    },
    {
      pattern: /^tokenomics$/,
      headings: ["TOKENOMICS EDUCATION"],
    },
    {
      pattern: /^nfts?$/,
      headings: ["NFTS EDUCATION"],
    },
    {
      pattern: /^(defi|decentralized finance)$/,
      headings: ["DECENTRALIZED FINANCE EDUCATION"],
    },
  ];

  if (conversationIntent === "EDUCATION") {
    const topic = text
      .replace(/^(what is|what are|explain|define)\s+/, "")
      .replace(/\?$/, "")
      .trim();

    const matchedTopic = educationalTopics.find(
      (item) => item.pattern.test(topic)
    );

    if (matchedTopic) {
      const requiredHeadings = [
        "GENERAL",
        ...matchedTopic.headings,
      ];

      const allSectionsAvailable = requiredHeadings.every(
        (heading) => getKnowledgeSections([heading]).length > 0
      );

      if (allSectionsAvailable) {
        return {
          knowledge: getKnowledgeSections(requiredHeadings),
          includeCurrentMarketContext: false,
          includePersonalizedReviewContext: false,
          includeSavedConversationContext: false,
        };
      }
    }
  }

  const isBasicEducationQuestion =
    knowledge !== tradenestxKnowledge;

  return {
    knowledge,
    includeCurrentMarketContext:
      !isBasicEducationQuestion,
    includePersonalizedReviewContext:
      !isBasicEducationQuestion,
    includeSavedConversationContext:
      !isBasicEducationQuestion,
  };
}