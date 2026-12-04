import { z } from "zod";
import { getPublishedGuide } from "@/lib/data/guide";
import { clientHash, jsonError, minutesAgo } from "@/lib/guest/server";
import { notify } from "@/lib/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { isReportPhotoFor } from "@/lib/uploads/report-photo";

const PER_CLIENT_PER_HOUR = 10;

const feedbackSchema = z
  .object({
    sessionId: z.string().regex(/^[a-z0-9-]{8,64}$/).optional(),
    kind: z.enum(["stay_rating", "missing_info", "issue", "comment"]),
    rating: z.number().int().min(1).max(5).optional(),
    message: z.string().trim().max(2000).optional(),
    context: z.string().trim().max(300).optional(),
    questionId: z.uuid().optional(),
    photoPath: z.string().max(300).optional(),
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
  const { data: property } = await admin
    .from("properties")
    .select("organization_id, name")
    .eq("id", guide.property.id)
    .maybeSingle();
  if (!property) return jsonError(404, "not_found");
  const scope = { organizationId: property.organization_id, propertyId: guide.property.id };
  if (!isReportPhotoFor(v.photoPath, scope)) return jsonError(400, "invalid_photo");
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
    photo_path: v.photoPath ?? null,
  });
  if (error) {
    console.error("guest feedback insert failed", error);
    return jsonError(500, "failed");
  }

  const link = `/app/properties/${guide.property.id}/insights`;
  if (v.kind === "issue") {
    await notify({ ...scope, type: "guest_issue", title: "En gjest har meldt fra om et problem", body: v.message ?? null, link, photoPath: v.photoPath });
  } else if (v.kind === "missing_info") {
    await notify({
      ...scope,
      type: "guest_missing_info",
      title: v.context ? `En gjest savnet informasjon om «${v.context}»` : "En gjest savnet informasjon",
      body: v.message ?? null,
      link,
    });
  } else if (v.kind === "stay_rating" && v.rating !== undefined && v.rating <= 2) {
    await notify({ ...scope, type: "guest_low_rating", title: `En gjest ga oppholdet ${v.rating} av 5`, body: v.message ?? null, link });
  }
  return Response.json({ ok: true }, { status: 201 });
}
