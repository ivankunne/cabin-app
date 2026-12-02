import { createTextStreamResponse, Output, streamText, toTextStream } from "ai";
import { buildAssistantInstructions } from "@/lib/ai/assistant-prompt";
import { askRequestSchema, assistantAnswerSchema, type AssistantAnswer } from "@/lib/ai/assistant-schema";
import { aiConfigured, models } from "@/lib/ai/models";
import { getPublishedGuide } from "@/lib/data/guide";
import { parseGuide, type GuestGuide } from "@/lib/domain/guide";
import { clientHash, jsonError, minutesAgo } from "@/lib/guest/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const PER_CLIENT_PER_HOUR = 30;
const PER_PROPERTY_PER_DAY = 500;

export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/ask">) {
  const { slug } = await params;
  if (!aiConfigured()) return jsonError(503, "unavailable");

  const parsed = askRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const { id, sessionId, question, locale, preview, history } = parsed.data;

  // Load ONLY published, guest-visible knowledge (or, for a host preview, the
  // draft guide — membership is checked inside get_guest_guide).
  let guide: GuestGuide | null;
  if (preview) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("get_guest_guide", { p_slug: slug, p_preview: true });
    guide = parseGuide(data);
  } else {
    guide = await getPublishedGuide(slug);
  }
  if (!guide) return jsonError(404, "not_found");

  const admin = preview ? null : createAdminClient();
  const hash = await clientHash(request);
  if (admin) {
    const [perClient, perProperty] = await Promise.all([
      admin
        .from("guest_questions")
        .select("id", { count: "exact", head: true })
        .eq("client_hash", hash)
        .gte("created_at", minutesAgo(60)),
      admin
        .from("guest_questions")
        .select("id", { count: "exact", head: true })
        .eq("property_id", guide.property.id)
        .gte("created_at", minutesAgo(24 * 60)),
    ]);
    if ((perClient.count ?? 0) >= PER_CLIENT_PER_HOUR || (perProperty.count ?? 0) >= PER_PROPERTY_PER_DAY) {
      return jsonError(429, "rate_limited");
    }
  }

  const startedAt = Date.now();
  const result = streamText({
    model: models.assistant,
    instructions: buildAssistantInstructions(guide),
    messages: [
      ...history.flatMap((turn) => [
        { role: "user" as const, content: turn.question },
        { role: "assistant" as const, content: turn.answer },
      ]),
      { role: "user", content: question },
    ],
    output: Output.object({ schema: assistantAnswerSchema }),
    maxOutputTokens: 900,
    temperature: 0.2,
    abortSignal: request.signal,
  });

  const knownIds = new Set(guide.items.map((i) => i.id));
  const record = async (answer: AssistantAnswer | null) => {
    if (!admin || !guide) return;
    const { error } = await admin.from("guest_questions").insert({
      id,
      property_id: guide.property.id,
      session_id: sessionId,
      question,
      answer: answer?.answer.slice(0, 4000) ?? null,
      outcome: answer ? answer.status : "error",
      source_item_ids: answer ? answer.sourceIds.filter((sid) => knownIds.has(sid)) : [],
      locale,
      client_hash: hash,
      model: models.assistant,
      latency_ms: Date.now() - startedAt,
    });
    if (error && error.code !== "23505") console.error("guest question log failed", error);
  };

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
        await record(await result.output);
        controller.close();
      } catch (error) {
        console.error("assistant failed", error);
        await record(null).catch(() => undefined);
        controller.error(error);
      }
    },
  });

  return createTextStreamResponse({ stream, headers: { "Cache-Control": "no-store" } });
}
