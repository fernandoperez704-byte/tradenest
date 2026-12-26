import type OpenAI from "openai";

import {
  getGabyKnowledgeDirectory,
  getKnowledgeSections,
} from "./gabyKnowledgeSelector";

export const gabyKnowledgeTool: OpenAI.ChatCompletionFunctionTool = {
  type: "function",
  function: {
    name: "get_platform_knowledge",
    description:
      "Retrieve relevant TradeNestX platform knowledge when needed. " +
      "Select only the sections necessary to answer the user's question. " +
      "Use platform knowledge to verify TradeNestX features, supported markets, and asset availability rather than assuming external exchange availability. " +
      "General trading education may not require platform knowledge.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        headings: {
          type: "array",
          items: {
            type: "string",
            enum: getGabyKnowledgeDirectory(),
          },
          description:
            "The relevant knowledge sections needed to answer the question.",
        },
      },
      required: ["headings"],
      additionalProperties: false,
    },
  },
};

export function retrieveGabyKnowledge(
  headings: string[]
): string {
  const availableHeadings = new Set(
    getGabyKnowledgeDirectory()
  );

  const validHeadings = Array.from(
    new Set(headings)
  ).filter((heading) =>
    availableHeadings.has(heading)
  );

  return getKnowledgeSections(validHeadings);
}

export function executeGabyKnowledgeTool(
  argumentsJson: string
): string {
  try {
    const args = JSON.parse(argumentsJson);

    if (
      !Array.isArray(args?.headings) ||
      !args.headings.every(
        (heading: unknown) => typeof heading === "string"
      )
    ) {
      return JSON.stringify({
        error: "Invalid knowledge section request.",
      });
    }

    const knowledge = retrieveGabyKnowledge(args.headings);

    console.log("[Gaby Knowledge Retrieval]", {
      requestedHeadings: args.headings,
      retrievedCharacters: knowledge.length,
    });

    return JSON.stringify({
      knowledge,
      available: knowledge.length > 0,
    });
  } catch {
    return JSON.stringify({
      error: "Unable to retrieve platform knowledge.",
    });
  }
}