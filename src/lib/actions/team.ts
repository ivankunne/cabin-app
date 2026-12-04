"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMembership, requireUser } from "@/lib/auth/dal";
import { emailLayout, emailParagraph, escapeHtml } from "@/lib/email/layout";
import { emailEnabled, sendEmail } from "@/lib/email/resend";
import { siteUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, uuid } from "@/lib/validation/common";

const GENERIC_ERROR = "Noe gikk galt. Prøv igjen om litt.";
const inviteSchema = z.object({
  email: z.email("Skriv inn en gyldig e-postadresse").trim().toLowerCase(),
  role: z.enum(["admin", "member"]).default("member"),
});

export async function inviteMember(input: unknown): Promise<ActionResult<{ link: string; emailed: boolean }>> {
  const { organizationId, organizationName, role, user } = await requireMembership();
  if (role === "member") return { ok: false, message: "Bare eiere og administratorer kan invitere." };
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? GENERIC_ERROR };
  const { email, role: newRole } = parsed.data;
  if (email === user.email?.toLowerCase()) return { ok: false, message: "Du er allerede med." };

  const supabase = await createClient();
  // A fresh invitation replaces an old one for the same address.
  await supabase.from("organization_invites").delete().eq("organization_id", organizationId).eq("email", email);
  const { data: invite, error } = await supabase
    .from("organization_invites")
    .insert({ organization_id: organizationId, email, role: newRole, invited_by: user.id })
    .select("token")
    .single();
  if (error || !invite) {
    console.error("inviteMember failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }

  const link = `${siteUrl()}/invite/${invite.token}`;
  let emailed = false;
  if (emailEnabled()) {
    const { data: me } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    const inviter = me?.full_name ?? user.email ?? "En vert";
    const html = emailLayout({
      siteUrl: siteUrl(),
      eyebrow: "Invitasjon",
      heading: `Bli med i ${organizationName} på Hostwell`,
      preheader: `${inviter} vil at du skal hjelpe til med stedene i ${organizationName}.`,
      content:
        emailParagraph(
          `${escapeHtml(inviter)} har invitert deg til å bli med i <strong>${escapeHtml(organizationName)}</strong> på Hostwell – der guidene, bookingene og meldingene fra gjestene samles.`,
        ) + emailParagraph("Invitasjonen gjelder i 14 dager."),
      cta: { href: link, label: "Bli med" },
      footer: "Forventet du ikke denne e-posten? Da kan du trygt se bort fra den.",
    });
    const result = await sendEmail({
      to: email,
      subject: `Invitasjon til ${organizationName} på Hostwell`,
      html,
      text: `${inviter} har invitert deg til ${organizationName} på Hostwell. Bli med: ${link}`,
    }).catch(() => null);
    emailed = Boolean(result && "sent" in result && result.sent !== false);
  }
  refresh();
  return { ok: true, data: { link, emailed } };
}

export async function revokeInvite(inviteId: string): Promise<ActionResult> {
  const { role } = await requireMembership();
  if (role === "member" || !uuid.safeParse(inviteId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase.from("organization_invites").delete().eq("id", inviteId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

export async function removeMember(userId: string): Promise<ActionResult> {
  const { organizationId, role, user } = await requireMembership();
  if (role === "member") return { ok: false, message: "Bare eiere og administratorer kan fjerne folk." };
  if (!uuid.safeParse(userId).success || userId === user.id) return { ok: false, message: GENERIC_ERROR };
  const admin = createAdminClient();
  const { data: target } = await admin
    .from("organization_members")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!target) return { ok: false, message: GENERIC_ERROR };
  if (target.role === "owner") return { ok: false, message: "Eieren kan ikke fjernes." };
  const { error } = await admin.from("organization_members").delete().eq("organization_id", organizationId).eq("user_id", userId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

/** Join an organisation from an invitation sent to this user's email address. */
export async function acceptInvite(token: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!/^[a-f0-9]{64}$/.test(token)) return { ok: false, message: "Invitasjonen er ugyldig." };
  const admin = createAdminClient();
  const { data: invite } = await admin
    .from("organization_invites")
    .select("id, organization_id, email, role, expires_at, accepted_at")
    .eq("token", token)
    .maybeSingle();
  if (!invite || invite.accepted_at || Date.parse(invite.expires_at) < Date.now()) {
    return { ok: false, message: "Invitasjonen er brukt eller utløpt. Be om en ny." };
  }
  if (invite.email !== user.email?.toLowerCase()) {
    return { ok: false, message: `Invitasjonen ble sendt til ${invite.email}. Logg inn med den adressen.` };
  }

  // A brand-new account comes with its own empty organisation; drop it so the
  // invited one is the only place the new teammate sees.
  const { data: own } = await admin.from("organization_members").select("organization_id, role").eq("user_id", user.id);
  for (const m of own ?? []) {
    if (m.organization_id === invite.organization_id || m.role !== "owner") continue;
    const [{ count: places }, { count: people }] = await Promise.all([
      admin.from("properties").select("id", { count: "exact", head: true }).eq("organization_id", m.organization_id),
      admin.from("organization_members").select("user_id", { count: "exact", head: true }).eq("organization_id", m.organization_id),
    ]);
    if ((places ?? 0) === 0 && (people ?? 0) === 1) await admin.from("organizations").delete().eq("id", m.organization_id);
  }

  const { error } = await admin
    .from("organization_members")
    .upsert({ organization_id: invite.organization_id, user_id: user.id, role: invite.role }, { onConflict: "organization_id,user_id" });
  if (error) {
    console.error("acceptInvite failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  await Promise.all([
    admin.from("organization_invites").update({ accepted_at: new Date().toISOString() }).eq("id", invite.id),
    admin.from("profiles").update({ active_organization_id: invite.organization_id }).eq("id", user.id),
  ]);
  // Everything (sidebar, account menu) now belongs to another organisation.
  revalidatePath("/app", "layout");
  redirect("/app");
}

/** Switch which organisation the host works in (form action from the account menu). */
export async function switchOrganization(organizationId: string): Promise<void> {
  const { user } = await requireMembership();
  if (!uuid.safeParse(organizationId).success) return;
  const supabase = await createClient();
  const { data } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (!data) return;
  await createAdminClient().from("profiles").update({ active_organization_id: organizationId }).eq("id", user.id);
  revalidatePath("/app", "layout");
  redirect("/app");
}
