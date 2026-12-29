import OpenAI from "openai";
import { AsyncLocalStorage } from "node:async_hooks";

import {
  GABY_COST_MODEL,
  calculateGabyUsageCost,
  gabyCostToUsd,
  type GabyTokenUsage,
} from "./gabyUsageCost";

import {
  reserveGabyCost,
  settleGabyCost,
} from "@/lib/gabyUsage";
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

type GabyRequestUsage = {
  calls: number;
  cost: number;
  accountingComplete: boolean;
  freeAllowance?: {
    userId: string;
    remaining: number;
  };
};

const gabyUsageStorage =
  new AsyncLocalStorage<GabyRequestUsage>();

export async function withGabyUsageMeter<T>(
  task: () => Promise<T>
): Promise<T> {
  const meter: GabyRequestUsage = {
    calls: 0,
    cost: 0,
    accountingComplete: true,
  };

  return gabyUsageStorage.run(meter, async () => {
    try {
      return await task();
    } finally {
      console.log("[Gaby Interaction Cost]", {
        calls: meter.calls,
        costNanoUsd: meter.cost,
        costUsd: gabyCostToUsd(meter.cost),
        accountingComplete: meter.accountingComplete,
      });
    }
  });
}

export function getCurrentGabyUsage() {
  return gabyUsageStorage.getStore();
}

function recordGabyUsage(
  usage: Partial<GabyTokenUsage>
) {
  const meter = gabyUsageStorage.getStore();

  if (!meter) return;

  meter.calls++;

  try {
    const cost = calculateGabyUsageCost(
      usage as GabyTokenUsage
    );

    meter.cost += cost;

    console.log("[Gaby Call Cost]", {
      costUsd: gabyCostToUsd(cost),
      interactionCostUsd: gabyCostToUsd(meter.cost),
    });
  } catch {
    meter.accountingComplete = false;

    console.warn("[Gaby Cost Accounting Incomplete]");
  }
}

export class GabyAllowanceError extends Error {
  constructor(
    public readonly reason: "INSUFFICIENT" | "CONCURRENT"
  ) {
    super(`Gaby allowance: ${reason}`);
    this.name = "GabyAllowanceError";
  }
}

export function enableGabyFreeAllowance(
  userId: string,
  remaining: number
) {
  const meter = getCurrentGabyUsage();

  if (!meter || meter.freeAllowance) {
    throw new Error("Invalid Gaby allowance scope.");
  }

  if (!Number.isSafeInteger(remaining) || remaining < 0) {
    throw new Error("Invalid Gaby remaining allowance.");
  }

  meter.freeAllowance = { userId, remaining };
}

function getResponseTokenUsage(
  response: OpenAI.Responses.Response
): Partial<GabyTokenUsage> {
  const details = response.usage?.input_tokens_details;

  return {
    model: response.model,
    inputTokens: response.usage?.input_tokens,
    cachedTokens: details?.cached_tokens,
    cacheWriteTokens:
      details &&
      "cache_write_tokens" in details &&
      typeof details.cache_write_tokens === "number"
        ? details.cache_write_tokens
        : undefined,
    outputTokens: response.usage?.output_tokens,
  };
}

async function createMeteredGabyResponse(
  request: OpenAI.Responses.ResponseCreateParamsNonStreaming
) {
  const meter = getCurrentGabyUsage();
  const allowance = meter?.freeAllowance;

  // Pro and existing non-metered operations retain
  // their original model request configuration.
  if (!allowance) {
    const response = await openai.responses.create(request);
    recordGabyUsage(getResponseTokenUsage(response));
    return response;
  }

  if (!meter.accountingComplete) {
    throw new Error("Previous Gaby usage could not be verified.");
  }

  if (request.model !== GABY_COST_MODEL) {
    throw new Error("Unsupported free allowance model.");
  }

  if (allowance.remaining <= 0) {
    throw new GabyAllowanceError("INSUFFICIENT");
  }

  // Count the complete input without model generation.
  const tokenCount = await openai.responses.inputTokens.count({
    model: request.model,
    input: request.input,
    instructions: request.instructions,
    tools: request.tools,
    tool_choice: request.tool_choice,
    parallel_tool_calls: request.parallel_tool_calls,
    text: request.text,
    reasoning: request.reasoning,
    truncation: request.truncation ?? undefined,
  });

  const inputTokens = tokenCount.input_tokens;

  if (
    !Number.isSafeInteger(inputTokens) ||
    inputTokens < 0
  ) {
    throw new Error("Invalid Gaby input token count.");
  }

  if (inputTokens > 272000) {
    throw new GabyAllowanceError("INSUFFICIENT");
  }

  // Do not assume the prompt cache will be reused.
  const maximumInputCost = calculateGabyUsageCost({
    model: GABY_COST_MODEL,
    inputTokens,
    cachedTokens: 0,
    cacheWriteTokens: inputTokens,
    outputTokens: 0,
  });

  const outputTokenCost = calculateGabyUsageCost({
    model: GABY_COST_MODEL,
    inputTokens: 0,
    outputTokens: 1,
  });

  const maxOutputTokens = Math.min(
    request.max_output_tokens ?? 128000,
    Math.floor(
      (allowance.remaining - maximumInputCost) /
      outputTokenCost
    )
  );

  if (maxOutputTokens < 16) {
    throw new GabyAllowanceError("INSUFFICIENT");
  }

  const maximumCost =
    maximumInputCost +
    maxOutputTokens * outputTokenCost;

  const reservationId = await reserveGabyCost(
    allowance.userId,
    maximumCost
  );

  if (!reservationId) {
    throw new GabyAllowanceError("CONCURRENT");
  }

  try {
    const response = await openai.responses.create(
      {
        ...request,
        service_tier: "default",
        max_output_tokens: maxOutputTokens,
      },
      { maxRetries: 0 }
    );

    const usage = getResponseTokenUsage(response);

    recordGabyUsage(usage);

    const actualCost = calculateGabyUsageCost(
      usage as GabyTokenUsage
    );

    await settleGabyCost(
      allowance.userId,
      reservationId,
      actualCost
    );

    allowance.remaining = Math.max(
      0,
      allowance.remaining - actualCost
    );

    console.log("[Gaby Free Allowance]", {
      actualCostUsd: gabyCostToUsd(actualCost),
      remainingUsd: gabyCostToUsd(allowance.remaining),
    });

    if (actualCost > maximumCost) {
      meter.accountingComplete = false;
      throw new Error("Gaby billing reservation exceeded.");
    }

    return response;
  } catch (error) {
    // If billing is uncertain, retain the reservation.
    // Never automatically refund potentially billed usage.
    meter.accountingComplete = false;
    throw error;
  }
}

export async function generateGabyTopicResponse(
  options: {
    messages: OpenAI.ChatCompletionMessageParam[];
  }
) {
  if (!getCurrentGabyUsage()?.freeAllowance) {
    return generateGabyResponse(options);
  }

  const input: OpenAI.Responses.ResponseInput =
    options.messages.map((message) => {
      if (
        typeof message.content !== "string" ||
        !(
          message.role === "system" ||
          message.role === "developer" ||
          message.role === "user" ||
          message.role === "assistant"
        )
      ) {
        throw new Error("Invalid Gaby classification input.");
      }

      return {
        role: message.role,
        content: message.content,
      };
    });

  const response = await createMeteredGabyResponse({
    model: GABY_COST_MODEL,
    input,
    store: false,
    max_output_tokens: 256,
  });

  if (
    response.status !== "completed" ||
    !response.output_text.trim()
  ) {
    throw new Error("Gaby classification was incomplete.");
  }

  return {
    choices: [
      {
        message: {
          content: response.output_text,
        },
      },
    ],
  };
}

export async function generateGabyResponse(
  options: Omit<OpenAI.ChatCompletionCreateParamsNonStreaming, "model">
) {
  if (getCurrentGabyUsage()?.freeAllowance) {
    throw new Error("Unreserved Gaby model request.");
  }

  const completion = await openai.chat.completions.create({
    ...options,
    model: "gpt-5.6-luna",
  });

  recordGabyUsage({
    model: completion.model,
    inputTokens: completion.usage?.prompt_tokens,
    cachedTokens:
      completion.usage?.prompt_tokens_details?.cached_tokens,
    outputTokens: completion.usage?.completion_tokens,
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

  const firstResponse = await createMeteredGabyResponse(request);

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

    finalResponse = await createMeteredGabyResponse({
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