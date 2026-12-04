import { z } from "zod";
import { clientHash, jsonError, memoryRateLimit } from "@/lib/guest/server";
import { notify } from "@/lib/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { stayDay } from "@/lib/domain/stays";

const schema = z.object({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  guests: z.number().int().min(1).max(50),
});

/** A guest tells the host roughly when they'll arrive and how many they are. */
export async function POST(request: Request, { params }: RouteContext<"/api/stay/[token]/arrival">) {
  const { token } = await params;
  if (!/^[a-f0-9]{32}$/.test(token)) return jsonError(404, "not_found");
  const hash = await clientHash(request);
  if (!memoryRateLimit(`arrival:${hash}`, 10, 60 * 60 * 1000)) return jsonError(429, "rate_limited");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");

  const admin = createAdminClient();
  const { data: stay } = await admin
    .from("stays")
    .select("id, property_id, organization_id, guest_name, check_in, arrival_eta, guest_count, properties!inner(name, status)")
    .eq("token", token)
    .is("ignored_at", null)
    .maybeSingle();
  const property = stay?.properties as unknown as { name: string; status: string } | undefined;
  if (!stay || property?.status !== "published") return jsonError(404, "not_found");

  const { time, guests } = parsed.data;
  const unchanged = stay.arrival_eta === time && stay.guest_count === guests;
  const { error } = await admin
    .from("stays")
    .update({ arrival_eta: time, guest_count: guests, arrival_submitted_at: new Date().toISOString() })
    .eq("id", stay.id);
  if (error) return jsonError(500, "failed");

  if (!unchanged) {
    const who = stay.guest_name ?? "Gjestene";
    await notify({
      organizationId: stay.organization_id,
      propertyId: stay.property_id,
      type: "guest_arrival",
      title: `${who} kommer ca. kl. ${time}`,
      body: `${guests} ${guests === 1 ? "gjest" : "gjester"} · ankomst ${stayDay(stay.check_in)} · ${property.name}`,
      link: `/app/properties/${stay.property_id}/stays`,
    });
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
