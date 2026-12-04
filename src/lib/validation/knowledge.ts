import { z } from "zod";
import { KNOWLEDGE_CATEGORIES, LOCAL_KIND_KEYS } from "@/lib/domain/categories";
import { optionalText, requiredText, uuid } from "./common";

export const localDetailsSchema = z.object({
  kind: z.enum(LOCAL_KIND_KEYS).default("other"),
  url: optionalText(500).refine(
    (v) => v === null || /^https?:\/\/\S+$/i.test(v),
    "Lenken må starte med https://",
  ),
  address: optionalText(300),
});

export type LocalDetails = z.output<typeof localDetailsSchema>;

export const knowledgeItemSchema = z
  .object({
    id: uuid.optional(),
    propertyId: uuid,
    category: z.enum(KNOWLEDGE_CATEGORIES),
    title: requiredText(140, "Gi punktet en tittel"),
    body: z.string().trim().max(8000, "Maks 8000 tegn").default(""),
    visibility: z.enum(["guest", "private"]).default("guest"),
    status: z.enum(["draft", "published"]).default("published"),
    isFeatured: z.boolean().default(false),
    /** Only on booking links (e.g. the door code). */
    stayOnly: z.boolean().default(false),
    details: z.record(z.string(), z.unknown()).default({}),
    /** undefined = leave the photo as is; null = remove it. */
    image: z
      .object({
        path: z.string().max(300),
        alt: optionalText(300),
        width: z.number().int().positive().max(20000),
        height: z.number().int().positive().max(20000),
      })
      .nullable()
      .optional(),
  })
  .transform((item, ctx) => {
    // The private area is always private, regardless of what the form sent.
    const visibility = item.category === "operations" ? "private" : item.visibility;
    let details: Record<string, unknown> = {};
    if (item.category === "local") {
      const parsed = localDetailsSchema.safeParse(item.details);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          ctx.addIssue({ ...issue, path: ["details", ...issue.path] });
        }
        return z.NEVER;
      }
      details = parsed.data;
    }
    return {
      ...item,
      visibility,
      details,
      // Private items are never "featured" on the guest page.
      isFeatured: visibility === "guest" ? item.isFeatured : false,
      stayOnly: visibility === "guest" ? item.stayOnly : false,
    } as const;
  });

export type KnowledgeItemInput = z.input<typeof knowledgeItemSchema>;
export type KnowledgeItemValues = z.output<typeof knowledgeItemSchema>;
