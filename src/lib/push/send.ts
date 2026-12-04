import "server-only";
import webpush from "web-push";
import { siteUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/** Push services require the sender's own https address, so local development doesn't push. */
export function pushEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && siteUrl().startsWith("https://"));
}

let configured = false;
function configure() {
  if (configured) return;
  webpush.setVapidDetails(siteUrl(), process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  configured = true;
}

export type PushMessage = { title: string; body?: string | null; url: string; tag?: string };

/** Sends a push to every device of every member of the organisation. Never throws. */
export async function pushToOrganization(organizationId: string, message: PushMessage): Promise<void> {
  if (!pushEnabled()) return;
  try {
    configure();
    const admin = createAdminClient();
    const { data: members } = await admin.from("organization_members").select("user_id").eq("organization_id", organizationId);
    const userIds = (members ?? []).map((m) => m.user_id);
    if (userIds.length === 0) return;
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").in("user_id", userIds);
    const payload = JSON.stringify({ title: message.title, body: message.body ?? "", url: message.url, tag: message.tag });
    await Promise.all(
      (subs ?? []).map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
            TTL: 60 * 60 * 24,
            urgency: "high",
          });
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          // The device unsubscribed or the browser dropped it.
          if (status === 404 || status === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
          else console.error("push failed", status);
        }
      }),
    );
  } catch (error) {
    console.error("pushToOrganization failed", error);
  }
}
