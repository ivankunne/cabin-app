import "server-only";
import { generateText, Output } from "ai";
import { z } from "zod";
import { buildAssistantInstructions } from "@/lib/ai/assistant-prompt";
import { aiConfigured, models } from "@/lib/ai/models";
import type { GuestGuide } from "@/lib/domain/guide";
import type { AskResponse } from "./schema";

/**
 * Optional language-model engine. Off unless ASSISTANT_ENGINE=llm and an AI
 * provider is configured; the built-in engine is always the fallback.
 */
export function llmEnabled(): boolean {
  return process.env.ASSISTANT_ENGINE === "llm" && aiConfigured();
}

const answerSchema = z.object({
  answer: z.string(),
  status: z.enum(["answered", "unknown", "refused"]),
  sourceIds: z.array(z.string()),
});

export async function answerWithLlm(guide: GuestGuide, question: string, signal?: AbortSignal): Promise<AskResponse> {
  const { output } = await generateText({
    model: models.assistant,
    instructions: buildAssistantInstructions(guide),
    prompt: question,
    output: Output.object({ schema: answerSchema }),
    maxOutputTokens: 900,
    temperature: 0.2,
    abortSignal: signal,
  });
  return output;
}
