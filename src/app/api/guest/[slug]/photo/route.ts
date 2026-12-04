import { getPublishedGuide } from "@/lib/data/guide";
import { clientHash, jsonError, memoryRateLimit } from "@/lib/guest/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { storeReportPhoto } from "@/lib/uploads/report-photo";

/** Photo for a guest problem report ("the hot water isn't working"). */
export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/photo">) {
  const { slug } = await params;
  const hash = await clientHash(request);
  if (!memoryRateLimit(`guest-photo:${hash}`, 10, 60 * 60 * 1000)) return jsonError(429, "rate_limited");

  const guide = await getPublishedGuide(slug);
  if (!guide) return jsonError(404, "not_found");
  const { data: property } = await createAdminClient()
    .from("properties")
    .select("organization_id")
    .eq("id", guide.property.id)
    .maybeSingle();
  if (!property) return jsonError(404, "not_found");

  const form = await request.formData().catch(() => null);
  const result = await storeReportPhoto(form?.get("photo"), {
    organizationId: property.organization_id,
    propertyId: guide.property.id,
  });
  if (!result.ok) return jsonError(result.status, result.code);
  return Response.json({ path: result.path }, { status: 201 });
}
