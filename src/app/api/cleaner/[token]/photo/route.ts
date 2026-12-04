import { propertyForCleanerToken } from "@/lib/data/cleaner";
import { clientHash, jsonError, memoryRateLimit } from "@/lib/guest/server";
import { storeReportPhoto } from "@/lib/uploads/report-photo";

/** Photo attached to a cleaner's report. */
export async function POST(request: Request, { params }: RouteContext<"/api/cleaner/[token]/photo">) {
  const { token } = await params;
  const hash = await clientHash(request);
  if (!memoryRateLimit(`cleaner-photo:${hash}`, 20, 60 * 60 * 1000)) return jsonError(429, "rate_limited");
  const property = await propertyForCleanerToken(token);
  if (!property) return jsonError(404, "not_found");
  const form = await request.formData().catch(() => null);
  const result = await storeReportPhoto(form?.get("photo"), { organizationId: property.organization_id, propertyId: property.id });
  if (!result.ok) return jsonError(result.status, result.code);
  return Response.json({ path: result.path }, { status: 201 });
}
