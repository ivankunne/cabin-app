import { propertyForCleanerToken } from "@/lib/data/cleaner";
import { cleanerReportSchema, type ReportKind } from "@/lib/domain/cleaner";
import { clientHash, jsonError, minutesAgo } from "@/lib/guest/server";
import { notify } from "@/lib/notifications/notify";
import type { NotificationType } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { isReportPhotoFor } from "@/lib/uploads/report-photo";

const PER_CLIENT_PER_HOUR = 20;

const reporterLabel = (who: string) => (who === "Renholderen" ? "renholderen" : who);

const NOTIFY: Record<ReportKind, { type: NotificationType; title: (name: string, who: string) => string }> = {
  done: { type: "cleaner_done", title: (name, who) => `${who} er ferdig med ${name}` },
  issue: { type: "cleaner_issue", title: (name, who) => `${who} meldte om noe ødelagt på ${name}` },
  restock: { type: "cleaner_restock", title: (name, who) => `Noe må fylles på – ${name} (fra ${reporterLabel(who)})` },
  note: { type: "cleaner_note", title: (name, who) => `Beskjed fra ${reporterLabel(who)} – ${name}` },
};

/** A cleaner reports "done", "something's broken", "needs restocking" or a note. */
export async function POST(request: Request, { params }: RouteContext<"/api/cleaner/[token]/report">) {
  const { token } = await params;
  const parsed = cleanerReportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const { kind, message, reporterName, photoPath } = parsed.data;
  if (kind !== "done" && !message && !photoPath) return jsonError(400, "empty_report");

  const property = await propertyForCleanerToken(token);
  if (!property) return jsonError(404, "not_found");
  const scope = { organizationId: property.organization_id, propertyId: property.id };
  if (!isReportPhotoFor(photoPath, scope)) return jsonError(400, "invalid_photo");

  const admin = createAdminClient();
  const hash = await clientHash(request);
  const { count } = await admin
    .from("operation_reports")
    .select("id", { count: "exact", head: true })
    .eq("client_hash", hash)
    .gte("created_at", minutesAgo(60));
  if ((count ?? 0) >= PER_CLIENT_PER_HOUR) return jsonError(429, "rate_limited");

  const { error } = await admin.from("operation_reports").insert({
    property_id: property.id,
    organization_id: property.organization_id,
    kind,
    message: message || null,
    photo_path: photoPath ?? null,
    reporter_name: reporterName || null,
    client_hash: hash,
  });
  if (error) {
    console.error("cleaner report failed", error);
    return jsonError(500, "failed");
  }

  const who = reporterName || "Renholderen";
  await notify({
    organizationId: property.organization_id,
    propertyId: property.id,
    type: NOTIFY[kind].type,
    title: NOTIFY[kind].title(property.name, who),
    body: message || undefined,
    link: `/app/properties/${property.id}/stays`,
    photoPath: photoPath ?? undefined,
  });

  return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
