import { createTextStreamResponse, Output, streamText, toTextStream, type ModelMessage } from "ai";
import { z } from "zod";
import { EXTRACTION_INSTRUCTIONS } from "@/lib/ai/extraction-prompt";
import { type Extraction, extractionSchema } from "@/lib/ai/extraction-schema";
import { aiConfigured, models } from "@/lib/ai/models";
import { getSessionUser } from "@/lib/auth/dal";
import type { Json, TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

const MAX_FILE_BASE64 = 4_000_000; // ~3 MB binary; Vercel request limit is 4.5 MB

const requestSchema = z
  .object({
    propertyId: z.uuid(),
    text: z.string().max(60_000).default(""),
    files: z
      .array(
        z.object({
          name: z.string().max(200),
          mediaType: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]),
          data: z.string().max(MAX_FILE_BASE64),
        }),
      )
      .max(4)
      .default([]),
  })
  .refine((v) => v.text.trim().length > 0 || v.files.length > 0, "Nothing to read")
  .refine((v) => v.files.reduce((sum, f) => sum + f.data.length, 0) <= MAX_FILE_BASE64, "Files too large");

function jsonError(status: number, message: string) {
  return Response.json({ message }, { status });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Du er logget ut. Logg inn igjen og prøv på nytt.");
  if (!aiConfigured()) {
    return jsonError(503, "Assistenten er ikke satt opp ennå. Du kan legge inn informasjonen manuelt.");
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "Vi kunne ikke lese innholdet. Sjekk at filene er PDF eller bilder under 3 MB.");
  }
  const { propertyId, text, files } = parsed.data;

  // RLS: returns nothing unless the user belongs to the property's org.
  const supabase = await createClient();
  const { data: property } = await supabase
    .from("properties")
    .select("id, name, area")
    .eq("id", propertyId)
    .maybeSingle();
  if (!property) return jsonError(404, "Fant ikke stedet.");

  const content: Extract<ModelMessage, { role: "user" }>["content"] = [
    {
      type: "text",
      text: `Property: ${property.name}${property.area ? ` (${property.area})` : ""}\n\n<host_material>\n${text.trim() || "(see attached files)"}\n</host_material>`,
    },
    ...files.map((file) => ({
      type: "file" as const,
      mediaType: file.mediaType,
      data: file.data,
      filename: file.name,
    })),
  ];

  const result = streamText({
    model: models.extraction,
    instructions: EXTRACTION_INSTRUCTIONS,
    messages: [{ role: "user", content }],
    output: Output.object({ schema: extractionSchema }),
    maxOutputTokens: 12_000,
    temperature: 0.2,
    abortSignal: request.signal,
  });

  // Stream partial output to the client, and persist the suggestions before
  // the stream closes — so when the client sees "done", the rows exist.
  const text$ = toTextStream({ stream: result.stream });
  const stream = new ReadableStream<string>({
    async start(controller) {
      const reader = text$.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
        const output = await result.output;
        await persistSuggestions(supabase, propertyId, user.id, output);
        controller.close();
      } catch (error) {
        console.error("extraction failed", error);
        controller.error(error);
      }
    },
  });

  return createTextStreamResponse({ stream });
}

async function persistSuggestions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string,
  userId: string,
  output: Extraction,
) {
  const rows: TablesInsert<"knowledge_items">[] = output.items
    .filter((item) => item.title.trim() && item.body.trim())
    .slice(0, 60)
    .map((item, index) => {
      const isLocal = item.category === "local";
      const url = item.url && /^https?:\/\/\S+$/i.test(item.url) ? item.url.slice(0, 500) : null;
      return {
        property_id: propertyId,
        category: item.category,
        title: item.title.trim().slice(0, 140),
        body: item.body.trim().slice(0, 8000),
        visibility: item.category === "operations" ? "private" : item.visibility,
        details: (isLocal ? { kind: item.localKind ?? "other", url, address: null } : {}) as Json,
        status: "suggested",
        source: "ai",
        source_excerpt: item.sourceExcerpt?.slice(0, 1000) || null,
        position: 1000 + index,
        created_by: userId,
        updated_by: userId,
      };
    });
  if (rows.length === 0) return;
  const { error } = await supabase.from("knowledge_items").insert(rows);
  if (error) throw error;
}
