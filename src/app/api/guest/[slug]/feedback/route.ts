import { z } from "zod";
import { getPublishedGuide } from "@/lib/data/guide";
import { clientHash, jsonError, minutesAgo } from "@/lib/guest/server";
import { createAdminClient } from "@/lib/supabase/admin";

const PER_CLIENT_PER_HOUR = 10;

const feedbackSchema = z
  .object({
    sessionId: z.string().regex(/^[a-z0-9-]{8,64}$/).optional(),
    kind: z.enum(["stay_rating", "missing_info", "issue", "comment"]),
    rating: z.number().int().min(1).max(5).optional(),
    message: z.string().trim().max(2000).optional(),
    context: z.string().trim().max(300).optional(),
    questionId: z.uuid().optional(),
  })
  .refine((v) => v.kind !== "stay_rating" || v.rating !== undefined, "rating required")
  .refine((v) => v.rating !== undefined || v.message || v.context, "empty feedback");

export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/feedback">) {
  const { slug } = await params;
  const parsed = feedbackSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");

  const guide = await getPublishedGuide(slug);
  if (!guide) return jsonError(404, "not_found");

  const admin = createAdminClient();
  const hash = await clientHash(request);
  const { count } = await admin
    .from("guest_feedback")
    .select("id", { count: "exact", head: true })
    .eq("client_hash", hash)
    .gte("created_at", minutesAgo(60));
  if ((count ?? 0) >= PER_CLIENT_PER_HOUR) return jsonError(429, "rate_limited");

  const v = parsed.data;
  // Only link to a question that belongs to this property.
  let questionId: string | null = null;
  if (v.questionId) {
    const { data } = await admin
      .from("guest_questions")
      .select("id")
      .eq("id", v.questionId)
      .eq("property_id", guide.property.id)
      .maybeSingle();
    questionId = data?.id ?? null;
  }

  const { error } = await admin.from("guest_feedback").insert({
    property_id: guide.property.id,
    session_id: v.sessionId ?? null,
    kind: v.kind,
    rating: v.rating ?? null,
    message: v.message || null,
    context: v.context || null,
    question_id: questionId,
    client_hash: hash,
  });
  if (error) {
    console.error("guest feedback insert failed", error);
    return jsonError(500, "failed");
  }
  return Response.json({ ok: true }, { status: 201 });
}
