import "server-only";
import { emailDetails, emailImage, emailLayout, emailQuote, escapeHtml } from "@/lib/email/layout";
import { emailEnabled, sendEmail } from "@/lib/email/resend";
import { siteUrl } from "@/lib/env";
import { pushToOrganization } from "@/lib/push/send";
import { photoUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { NOTIFICATION_META, type NotificationType } from "./types";

type NotifyInput = {
  organizationId: string;
  propertyId?: string | null;
  type: NotificationType;
  title: string;
  /** Text someone else wrote (guest, cleaner) — shown as a quote. */
  body?: string | null;
  /** In-app path, e.g. /app/properties/…/insights */
  link?: string | null;
  photoPath?: string | null;
  /** Skip if an unread notification of this type exists for the property within this many hours. */
  dedupeHours?: number;
};

/**
 * Records a notification for everyone in the organisation, and for urgent
 * types emails each member who has email alerts on. Never throws: a failed
 * notification must not break the guest or cleaner action that caused it.
 */
export async function notify(input: NotifyInput): Promise<void> {
  const meta = NOTIFICATION_META[input.type];
  try {
    const admin = createAdminClient();

    if (input.dedupeHours && input.propertyId) {
      const since = new Date(Date.now() - input.dedupeHours * 3_600_000).toISOString();
      const { count } = await admin
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("property_id", input.propertyId)
        .eq("type", input.type)
        .is("read_at", null)
        .gte("created_at", since);
      if ((count ?? 0) > 0) return;
    }

    const { error } = await admin.from("notifications").insert({
      organization_id: input.organizationId,
      property_id: input.propertyId ?? null,
      type: input.type,
      title: input.title.slice(0, 200),
      body: input.body?.slice(0, 1000) ?? null,
      link: input.link ?? null,
      urgent: meta.urgent,
    });
    if (error) throw error;

    await Promise.all([
      // Every notification reaches phones that turned push on; urgent ones are emailed too.
      pushToOrganization(input.organizationId, {
        title: input.title,
        body: input.body,
        url: input.link ?? "/app/notifications",
        tag: input.type,
      }),
      meta.urgent && emailEnabled() ? emailMembers(admin, input) : null,
    ]);
  } catch (error) {
    console.error("notify failed", error);
  }
}

async function emailMembers(admin: ReturnType<typeof createAdminClient>, input: NotifyInput) {
  const [{ data: members }, { data: property }] = await Promise.all([
    admin.from("organization_members").select("user_id").eq("organization_id", input.organizationId),
    input.propertyId
      ? admin.from("properties").select("name").eq("id", input.propertyId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const userIds = (members ?? []).map((m) => m.user_id);
  if (userIds.length === 0) return;

  const { data: prefs } = await admin.from("profiles").select("id, email_alerts").in("id", userIds);
  const optedOut = new Set((prefs ?? []).filter((p) => !p.email_alerts).map((p) => p.id));

  const base = siteUrl();
  const label = NOTIFICATION_META[input.type].label;
  const html = emailLayout({
    siteUrl: base,
    eyebrow: property?.name ? `${label} · ${property.name}` : label,
    heading: input.title,
    preheader: input.body?.slice(0, 120) ?? input.title,
    content:
      (input.body ? emailQuote(escapeHtml(input.body)) : "") +
      (input.photoPath ? emailImage(photoUrl(input.photoPath), "Bilde fra rapporten") : "") +
      (property?.name ? emailDetails([["Sted", escapeHtml(property.name)]]) : ""),
    cta: { href: `${base}${input.link ?? "/app/notifications"}`, label: "Åpne i Hostwell" },
    footer: "Du får denne e-posten fordi du har slått på e-postvarsler. Du kan endre det under «Konto og vertskap».",
  });
  const text = `${input.title}\n\n${input.body ?? ""}\n\nÅpne i Hostwell: ${base}${input.link ?? "/app/notifications"}`;

  for (const userId of userIds) {
    if (optedOut.has(userId)) continue;
    const { data } = await admin.auth.admin.getUserById(userId);
    const email = data.user?.email;
    if (!email) continue;
    await sendEmail({ to: email, subject: `${input.title} – ${property?.name ?? "Hostwell"}`, html, text }).catch((e) =>
      console.error("alert email failed", e),
    );
  }
}
