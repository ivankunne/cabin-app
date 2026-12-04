import { z } from "zod";
import { getPublishedGuide } from "@/lib/data/guide";
import { clientHash, jsonError, minutesAgo } from "@/lib/guest/server";
import { notify } from "@/lib/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";

const PER_CLIENT_PER_HOUR = 10;

const schema = z
  .object({
    extraId: z.uuid(),
    stayToken: z.string().regex(/^[a-f0-9]{32}$/).optional(),
    name: z.string().trim().max(120).optional(),
    contact: z.string().trim().max(200).optional(),
    message: z.string().trim().max(1000).optional(),
  })
  // Without a booking link the host has no other way to answer.
  .refine((v) => v.stayToken || (v.contact && v.contact.length >= 5), { path: ["contact"] });

/** A guest asks for an extra (late checkout, firewood …). The host approves or declines. */
export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/extras">) {
  const { slug } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const v = parsed.data;

  const guide = await getPublishedGuide(slug);
  if (!guide) return jsonError(404, "not_found");
  const admin = createAdminClient();
  const hash = await clientHash(request);
  const { count } = await admin
    .from("extra_requests")
    .select("id", { count: "exact", head: true })
    .eq("client_hash", hash)
    .gte("created_at", minutesAgo(60));
  if ((count ?? 0) >= PER_CLIENT_PER_HOUR) return jsonError(429, "rate_limited");

  const [{ data: extra }, { data: stay }] = await Promise.all([
    admin
      .from("extras")
      .select("id, title, property_id, organization_id")
      .eq("id", v.extraId)
      .eq("property_id", guide.property.id)
      .eq("active", true)
      .maybeSingle(),
    v.stayToken
      ? admin
          .from("stays")
          .select("id, guest_name, property_id")
          .eq("token", v.stayToken)
          .is("ignored_at", null)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!extra) return jsonError(404, "not_found");
  if (v.stayToken && stay?.property_id !== guide.property.id) return jsonError(404, "not_found");

  const { error } = await admin.from("extra_requests").insert({
    property_id: extra.property_id,
    organization_id: extra.organization_id,
    extra_id: extra.id,
    extra_title: extra.title,
    stay_id: stay?.id ?? null,
    guest_name: v.name || null,
    contact: v.contact || null,
    message: v.message || null,
    client_hash: hash,
  });
  if (error) {
    console.error("extra request failed", error);
    return jsonError(500, "failed");
  }

  const who = stay?.guest_name ?? v.name ?? "En gjest";
  await notify({
    organizationId: extra.organization_id,
    propertyId: extra.property_id,
    type: "extra_request",
    title: `${who} vil ha: ${extra.title}`,
    body: [v.message, v.contact && `Kontakt: ${v.contact}`].filter(Boolean).join("\n") || null,
    link: `/app/properties/${extra.property_id}/extras`,
  });
  return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
