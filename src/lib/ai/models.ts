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

/**
 * True when the AI Gateway can authenticate: an explicit API key, or — on
 * Vercel — the deployment's OIDC identity (provided per request, not always
 * as an env var). Set AI_DISABLED=1 to switch AI features off entirely.
 * Gateway/provider failures are still handled gracefully by the callers.
 */
export function aiConfigured(): boolean {
  if (process.env.AI_DISABLED === "1") return false;
  return Boolean(
    process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL === "1",
  );
}
