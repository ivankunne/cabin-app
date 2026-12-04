import { z } from "zod";
import { getSessionUser } from "@/lib/auth/dal";
import { jsonError } from "@/lib/guest/server";
import { createClient } from "@/lib/supabase/server";

const subscription = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

/** This device wants push notifications. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "unauthorized");
  const parsed = subscription.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const supabase = await createClient();
  // Same device again (or re-subscribed): replace the old row.
  await supabase.from("push_subscriptions").delete().eq("endpoint", parsed.data.endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({
    user_id: user.id,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
  });
  if (error) {
    console.error("push subscribe failed", error);
    return jsonError(500, "failed");
  }
  return Response.json({ ok: true }, { status: 201 });
}

/** This device no longer wants push notifications. */
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "unauthorized");
  const endpoint = new URL(request.url).searchParams.get("endpoint");
  if (!endpoint) return jsonError(400, "invalid_request");
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return Response.json({ ok: true });
}
