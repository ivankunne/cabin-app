import { z } from "zod";

export const askRequestSchema = z.object({
  id: z.uuid(),
  sessionId: z.string().regex(/^[a-z0-9-]{8,64}$/),
  question: z.string().trim().min(2).max(500),
  locale: z.enum(["nb", "en"]),
  preview: z.boolean().default(false),
});

export type AskResponse = {
  status: "answered" | "unknown" | "refused";
  answer: string;
  sourceIds: string[];
};
