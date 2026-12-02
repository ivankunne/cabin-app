import { z } from "zod";
import { KNOWLEDGE_CATEGORIES, LOCAL_KIND_KEYS } from "@/lib/domain/categories";

/**
 * Structured output for onboarding extraction. Shared by the route (model
 * output) and the client (streaming preview via useObject).
 */
export const extractionSchema = z.object({
  items: z
    .array(
      z.object({
        category: z
          .enum(KNOWLEDGE_CATEGORIES)
          .describe(
            "arrival: directions, keys/codes, parking on arrival. home: how to use the house and equipment. rules: house rules. departure: check-out tasks. local: recommendations nearby. safety: emergencies and safety equipment. about: description, history, layout, accessibility. operations: host-only notes (cleaning, maintenance, suppliers, restocking).",
          ),
        title: z.string().describe("Short, specific title a guest would scan for, e.g. 'Badstue' or 'Parkering'."),
        body: z
          .string()
          .describe("Clear, practical instructions in the source language. Steps on separate lines starting with '- '."),
        visibility: z
          .enum(["guest", "private"])
          .describe("private for anything only the host or cleaners should see."),
        localKind: z.enum(LOCAL_KIND_KEYS).nullable().describe("Only for category 'local'; otherwise null."),
        url: z.string().nullable().describe("A URL from the source if one belongs to this item; otherwise null."),
        sourceExcerpt: z.string().describe("A short verbatim excerpt (max ~200 chars) from the source this is based on."),
      }),
    )
    .describe("One item per distinct topic a guest might look up."),
  facts: z
    .object({
      wifiNetwork: z.string().nullable(),
      wifiPassword: z.string().nullable(),
      checkInTime: z.string().nullable().describe("24h HH:MM"),
      checkOutTime: z.string().nullable().describe("24h HH:MM"),
      hostPhone: z.string().nullable(),
      hostEmail: z.string().nullable(),
      maxGuests: z.number().nullable(),
      address: z.string().nullable(),
    })
    .describe("Structured facts stated explicitly in the source. null when not stated."),
});

export type Extraction = z.infer<typeof extractionSchema>;
export type ExtractedFacts = Extraction["facts"];
