import { z } from "zod";
import { getPublishedGuide } from "@/lib/data/guide";
import { clientHash, jsonError, memoryRateLimit } from "@/lib/guest/server";
import { createAdminClient } from "@/lib/supabase/admin";

const eventSchema = z.object({
  sessionId: z.string().regex(/^[a-z0-9-]{8,64}$/),
  type: z.enum(["view", "open_section", "copy_wifi", "open_assistant", "call_host"]),
  target: z.string().trim().max(100).optional(),
});

/** Anonymous usage beacons that power "what guests look at" insights. */
export async function POST(request: Request, { params }: RouteContext<"/api/guest/[slug]/events">) {
  const { slug } = await params;
  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");

  const hash = await clientHash(request);
  if (!memoryRateLimit(`events:${hash}`, 120, 60 * 60 * 1000)) return new Response(null, { status: 204 });

  const guide = await getPublishedGuide(slug);
  if (!guide) return jsonError(404, "not_found");

  const { error } = await createAdminClient().from("guest_events").insert({
    property_id: guide.property.id,
    session_id: parsed.data.sessionId,
    type: parsed.data.type,
    target: parsed.data.target ?? null,
  });
  if (error) console.error("guest event insert failed", error);
  return new Response(null, { status: 204 });
}
