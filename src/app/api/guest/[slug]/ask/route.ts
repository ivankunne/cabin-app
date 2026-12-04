import { answerFromGuide } from "@/lib/assistant/engine";
import { detectQuestionLocale } from "@/lib/assistant/language";
import { answerWithLlm, llmEnabled } from "@/lib/assistant/llm";
import { askRequestSchema, type AskResponse } from "@/lib/assistant/schema";
import { getPublishedGuide, getStayGuide } from "@/lib/data/guide";
import { isCompleteIn, parseGuide, type GuestGuide } from "@/lib/domain/guide";
import type { GuestLocale } from "@/lib/i18n/guest-locale";
import { clientHash, jsonError, minutesAgo } from "@/lib/guest/server";
import { notify } from "@/lib/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const PER_CLIENT_PER_HOUR = 60;
const PER_PROPERTY_PER_DAY = 1000;

/**
 * Guest questions. Answers come only from the property's published,
 * guest-visible guide (or, for a host preview, the draft guide — membership
 * is checked inside get_guest_guide). Every question is logged for insights.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/ask">) {
  const { slug } = await params;
  const parsed = askRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const { id, sessionId, question, preview, stayToken } = parsed.data;
  const loadGuide = async (l: GuestLocale): Promise<GuestGuide | null> => {
    if (preview) {
      const supabase = await createClient();
      const { data } = await supabase.rpc("get_guest_guide", { p_slug: slug, p_preview: true, p_locale: l });
      return parseGuide(data);
    }
    if (stayToken) {
      // A booking's stay link may include stay-only entries (e.g. the door code).
      const g = await getStayGuide(stayToken, l);
      return g && g.property.slug === slug ? g : null;
    }
    return getPublishedGuide(slug, l);
  };

  // Answer in the language the guest wrote in, even if the page is open in
  // another one — but only if the guide is fully translated into it, so an
  // answer never mixes languages. Otherwise English, otherwise the original.
  let locale: GuestLocale = detectQuestionLocale(question) ?? parsed.data.locale;
  let guide = await loadGuide(locale);
  if (guide && !isCompleteIn(guide, locale)) {
    const content = guide.property.contentLanguage as GuestLocale;
    const english = locale !== "en" && content !== "en" ? await loadGuide("en") : null;
    if (english && isCompleteIn(english, "en")) {
      locale = "en";
      guide = english;
    } else {
      locale = content;
      guide = await loadGuide(content);
    }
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
  let engine = "builtin";
  let result: AskResponse;
  if (llmEnabled()) {
    try {
      result = await answerWithLlm(guide, question, request.signal);
      engine = "llm";
    } catch (error) {
      console.error("LLM assistant failed; falling back to built-in", error);
      result = answerFromGuide(guide, question, locale);
    }
  } else {
    result = answerFromGuide(guide, question, locale);
  }

  const knownIds = new Set(guide.items.map((i) => i.id));
  result = { ...result, sourceIds: result.sourceIds.filter((sid) => knownIds.has(sid)) };

  if (admin) {
    const { error } = await admin.from("guest_questions").insert({
      id,
      property_id: guide.property.id,
      session_id: sessionId,
      question,
      answer: result.answer.slice(0, 4000),
      outcome: result.status,
      source_item_ids: result.sourceIds,
      locale,
      client_hash: hash,
      model: engine,
      latency_ms: Date.now() - startedAt,
    });
    if (error && error.code !== "23505") console.error("guest question log failed", error);

    if (result.status === "unknown") {
      const { data: property } = await admin
        .from("properties")
        .select("organization_id")
        .eq("id", guide.property.id)
        .maybeSingle();
      if (property) {
        await notify({
          organizationId: property.organization_id,
          propertyId: guide.property.id,
          type: "guest_unanswered",
          title: "Guiden manglet svar på et spørsmål",
          body: question,
          link: `/app/properties/${guide.property.id}/insights`,
          // One heads-up at a time; the rest collect under Innsikt.
          dedupeHours: 6,
        });
      }
    }
  }

  return Response.json({ ...result, locale } satisfies AskResponse, { headers: { "Cache-Control": "no-store" } });
}
