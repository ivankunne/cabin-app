import { z } from "zod";
import { GUEST_LOCALES } from "@/lib/i18n/guest-locale";

export const askRequestSchema = z.object({
  id: z.uuid(),
  sessionId: z.string().regex(/^[a-z0-9-]{8,64}$/),
  question: z.string().trim().min(2).max(500),
  locale: z.enum(GUEST_LOCALES),
  preview: z.boolean().default(false),
  stayToken: z.string().regex(/^[a-f0-9]{32}$/).optional(),
});

export type AskResponse = {
  status: "answered" | "unknown" | "refused";
  answer: string;
  sourceIds: string[];
  /** Only the relevant lines of the source entry were returned. */
  partial?: boolean;
  /** Language of the answer (follows the question, not necessarily the page). */
  locale?: (typeof GUEST_LOCALES)[number];
};

export const rateRequestSchema = z.object({
  questionId: z.uuid(),
  sessionId: z.string().regex(/^[a-z0-9-]{8,64}$/),
  helpful: z.boolean(),
});
