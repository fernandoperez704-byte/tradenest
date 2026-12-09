import OpenAI from "openai";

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