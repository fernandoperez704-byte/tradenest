import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  maxRetries: 0,
});

try {
  const response = await openai.responses.create({
    model: "gpt-6-luna",

    reasoning: {
      effort: "low",
    },

    tools: [
      {
        type: "web_search",
        search_context_size: "medium",
      },
    ],

    tool_choice: "required",
    max_tool_calls: 2,
    max_output_tokens: 2000,

    include: ["web_search_call.action.sources"],

    text: {
      format: {
        type: "json_schema",
        name: "daily_market_brief",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            headlines: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  title: { type: "string" },
                  source: { type: "string" },
                  publishedAt: { type: "string" },
                  url: { type: "string" },
                  summary: { type: "string" },
                  gabyInsight: { type: "string" },
                },
                required: [
                  "title",
                  "source",
                  "publishedAt",
                  "url",
                  "summary",
                  "gabyInsight",
                ],
              },
            },
            breakdown: {
              type: "string",
            },
            concepts: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  title: { type: "string" },
                  explanation: { type: "string" },
                },
                required: ["title", "explanation"],
              },
            },
            categories: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: [
            "headlines",
            "breakdown",
            "concepts",
            "categories",
          ],
        },
      },
    },

    input: `
      Find the latest significant financial market news
      from reliable financial news sources.

      Prioritize news published within the last 24 hours.
      If there is insufficient verified news, expand
      the search to the last 72 hours.

      Cover important developments in:
      - Cryptocurrency
      - Stocks
      - ETFs
      - Global economy
      - Interest rates and monetary policy
      - Commodities and forex

      Prioritize developments that directly affect
      financial markets and trader awareness.

      Search specifically for recent developments in
      Bitcoin, Ethereum, major stock indexes,
      institutional investment, ETFs, central banks,
      inflation, employment, and global market conditions.

      On weekends, include developments from the
      most recent trading session and ongoing
      cryptocurrency market developments.

      Search across multiple reliable financial sources,
      including Reuters, Associated Press, CNBC,
      Bloomberg, CoinDesk, The Block and Cointelegraph.

      Include a dedicated search for cryptocurrency
      market developments using cryptocurrency
      news publishers.

      Aim for balanced coverage across cryptocurrency,
      traditional financial markets and macroeconomics,
      whenever reliable recent news is available.

      Return up to 5 verified news stories.
      Return fewer stories if necessary.

      Every source URL must link directly to the
      specific article, not a homepage, news listing,
      search results page, or category page.

      For each story, include:
      - Headline
      - Source
      - Actual publication date
      - Original article URL
      - Short factual summary
      - Beginner-friendly educational explanation

      Clearly distinguish recent developments from
      older developments.

      Do not include multiple stories covering
      the same market event.

      Use the actual article publication date,
      not the date when the reported event occurred.

      Format publishedAt as YYYY-MM-DD.

      Each article URL must correspond to a source
      cited by the web search tool.

      Write gabyInsight as a beginner-friendly
      educational explanation of why the news matters.

      Write breakdown as a combined educational
      overview of the reported market developments.

      Include 3 to 5 relevant educational concepts
      with short beginner-friendly explanations.

      Include categories representing the markets
      and topics covered by the news.

      Return only the requested structured JSON.

      If no reliable news is available, return an
      empty headlines array and explain the limited
      coverage in breakdown.

      Never invent headlines, dates, facts or URLs.
      Do not provide predictions or trading signals.
    `,
  });

  const brief = JSON.parse(response.output_text);

  const sourceUrls = new Set(
    response.output
      .filter(
        (item) =>
          item.type === "web_search_call" &&
          item.status === "completed"
      )
      .flatMap((item) => item.action?.sources ?? [])
      .filter((source) => source.type === "url")
      .map((source) => source.url)
  );

  const sourceValidation = brief.headlines.map((headline) => ({
    title: headline.title,
    url: headline.url,
    sourceMatched: sourceUrls.has(headline.url),
  }));

  console.log("\nNEWS:\n");
  console.log(JSON.stringify(brief, null, 2));

  console.log("\nSOURCE VALIDATION:\n");
  console.table(sourceValidation);

  console.log("\nTOTAL UNIQUE SEARCH SOURCES:", sourceUrls.size);

  console.log(
    "\nALL SOURCES MATCHED:",
    sourceValidation.length > 0 &&
      sourceValidation.every((item) => item.sourceMatched)
  );

  console.log("\nUSAGE:\n");
  console.log(response.usage);

  console.log("\nFULL OUTPUT:\n");
  console.log(JSON.stringify(response.output, null, 2));
} catch (error) {
  console.error(error);
}