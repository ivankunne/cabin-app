import { rateRequestSchema } from "@/lib/assistant/schema";
import { getPublishedGuide } from "@/lib/data/guide";
import { jsonError } from "@/lib/guest/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * "Was this helpful?" on an assistant answer. Only the browser session that
 * asked the question can rate it.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/rate">) {
  const { slug } = await params;
  const parsed = rateRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");

  const guide = await getPublishedGuide(slug);
  if (!guide) return jsonError(404, "not_found");

  const { error } = await createAdminClient()
    .from("guest_questions")
    .update({ helpful: parsed.data.helpful })
    .eq("id", parsed.data.questionId)
    .eq("session_id", parsed.data.sessionId)
    .eq("property_id", guide.property.id);
  if (error) {
    console.error("rate answer failed", error);
    return jsonError(500, "failed");
  }
  return new Response(null, { status: 204 });
}
