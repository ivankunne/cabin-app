import "server-only";

/**
 * Model routing goes through the Vercel AI Gateway using "provider/model"
 * ids, so switching provider or model is an env change, not a code change.
 */
export const models = {
  /** Guest assistant: fast and inexpensive, answers from supplied knowledge. */
  assistant: process.env.AI_MODEL_ASSISTANT || "anthropic/claude-haiku-5.5",
  /** Onboarding extraction: reads long documents, PDFs and photos. */
  extraction: process.env.AI_MODEL_EXTRACTION || "anthropic/claude-sonnet-5.5",
} as const;

export function aiConfigured(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
}
