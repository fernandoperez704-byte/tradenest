import OpenAI from "openai";
import { GABY_RESPONSE_LANGUAGE_POLICY } from "./gabyCore";

import {
  gabyKnowledgeTool,
  executeGabyKnowledgeTool,
} from "./gabyKnowledgeTool";

import {
  gabyContextTool,
  executeGabyContextTool,
  type GabyAvailableContext,
  type GabyEngineHighlightPlan,
} from "./gabyContextTool";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateGabyResponse(
  options: Omit<OpenAI.ChatCompletionCreateParamsNonStreaming, "model">
) {
  const completion = await openai.chat.completions.create({
    ...options,
    model: "gpt-5.6-luna",
  });

  console.log("[Gaby AI Usage]", {
    model: completion.model,
    inputTokens: completion.usage?.prompt_tokens,
    cachedTokens:
      completion.usage?.prompt_tokens_details?.cached_tokens,
    outputTokens: completion.usage?.completion_tokens,
    reasoningTokens:
      completion.usage?.completion_tokens_details?.reasoning_tokens,
    totalTokens: completion.usage?.total_tokens,
  });

  return completion;
}

export async function generateGabyIndependentResponse(
  options: Omit<OpenAI.ChatCompletionCreateParamsNonStreaming, "model">,
  availableContext?: GabyAvailableContext,
  responseFormat: "json_object" | "text" = "json_object",
  maxToolRounds: 1 | 2 = 1
) {
  const input: OpenAI.Responses.ResponseInput = options.messages.map(
    (message, index) => {
      if (
        typeof message.content !== "string" ||
        !(
          message.role === "system" ||
          message.role === "user" ||
          message.role === "assistant" ||
          message.role === "developer"
        )
      ) {
        throw new Error("Unsupported Gaby message format.");
      }

      if (
        index === 0 &&
        message.role === "developer"
      ) {
        const stableContent = {
          type: "input_text" as const,
          text: message.content,
          prompt_cache_breakpoint: {
            mode: "explicit" as const,
          },
        };

        return {
          role: "developer" as const,
          content: [stableContent],
        };
      }

      return {
        role: message.role,
        content: message.content,
      };
    }
  );

  const availableTools = availableContext
    ? [gabyKnowledgeTool, gabyContextTool]
    : [gabyKnowledgeTool];

  const tools: OpenAI.Responses.FunctionTool[] =
    availableTools.map((tool) => ({
      type: "function",
      name: tool.function.name,
      description: tool.function.description,
      parameters: tool.function.parameters ?? {},
      strict: true,
    }));

  function logUsage(response: OpenAI.Responses.Response) {
    const inputDetails = response.usage?.input_tokens_details;

    console.log("[Gaby AI Usage]", {
      cacheWriteTokens:
        inputDetails && "cache_write_tokens" in inputDetails
          ? inputDetails.cache_write_tokens
          : undefined,
      model: response.model,
      inputTokens: response.usage?.input_tokens,
      cachedTokens:
        response.usage?.input_tokens_details?.cached_tokens,
      outputTokens: response.usage?.output_tokens,
      reasoningTokens:
        response.usage?.output_tokens_details?.reasoning_tokens,
      totalTokens: response.usage?.total_tokens,
    });
  }

  const request: OpenAI.Responses.ResponseCreateParamsNonStreaming = {
    model: "gpt-5.6-luna",
    instructions: GABY_RESPONSE_LANGUAGE_POLICY,
    input,
    store: false,
    tools,
    tool_choice: "auto",
    parallel_tool_calls: !!availableContext,
    text: {
      format: {
        type: responseFormat,
      },
    },
    include: ["reasoning.encrypted_content"],
  };

  console.log("[Gaby Independent Request Size]", {
    messages: input.map((message) => ({
      role: "role" in message ? message.role : "unknown",
      characters: JSON.stringify(message).length,
    })),
    totalInputCharacters: JSON.stringify(input).length,
    toolCharacters: JSON.stringify(tools).length,
    totalRequestCharacters: JSON.stringify(request).length,
  });

  const firstResponse = await openai.responses.create(request);

  logUsage(firstResponse);

  let finalResponse = firstResponse;

  let conversationInput: OpenAI.Responses.ResponseInput = [
    ...input,
  ];

  const engineHighlightPlans =
    new Map<string, GabyEngineHighlightPlan>();

  for (let round = 0; round < maxToolRounds; round++) {
    const toolCalls = finalResponse.output.filter(
      (item) => item.type === "function_call"
    );

    if (toolCalls.length === 0) {
      break;
    }

    const toolOutputs: OpenAI.Responses.ResponseInput =
      await Promise.all(
        toolCalls.map(async (call) => {
          const output =
            call.name === "get_platform_knowledge"
              ? executeGabyKnowledgeTool(call.arguments)
              : call.name === "get_relevant_context" &&
                  availableContext
                ? await executeGabyContextTool(
                    call.arguments,
                    availableContext
                  )
                : JSON.stringify({
                    error: "Unsupported tool request.",
                  });

          if (call.name === "get_relevant_context") {
            const result = JSON.parse(output);

            const plan = result.plannedEngineHighlightCommand as
              GabyEngineHighlightPlan | undefined;

            if (plan) {
              engineHighlightPlans.set(
                JSON.stringify(plan),
                plan
              );
            }
          }

          return {
            type: "function_call_output" as const,
            call_id: call.call_id,
            output,
          };
        })
      );

    conversationInput = [
      ...conversationInput,
      ...finalResponse.output.filter(
        (item) =>
          item.type === "reasoning" ||
          item.type === "function_call" ||
          item.type === "message"
      ),
      ...toolOutputs,
    ];

    finalResponse = await openai.responses.create({
      ...request,
      input: conversationInput,
      tool_choice:
        round + 1 < maxToolRounds ? "auto" : "none",
    });

    logUsage(finalResponse);
  }

  if (
    finalResponse.status !== "completed" ||
    !finalResponse.output_text.trim()
  ) {
    throw new Error("Gaby independent response was incomplete.");
  }

  return {
    plannedEngineHighlightCommand:
      engineHighlightPlans.size === 1
        ? engineHighlightPlans.values().next().value ?? null
        : null,
    choices: [
      {
        message: {
          content: finalResponse.output_text,
        },
      },
    ],
  };
}