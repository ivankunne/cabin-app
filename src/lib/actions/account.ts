"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { guideTags } from "@/lib/domain/guide";
import { siteUrl } from "@/lib/env";
import { PHOTO_BUCKET } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors } from "@/lib/validation/common";

async function requestOrigin(): Promise<string> {
  const origin = (await headers()).get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : siteUrl();
}

const accountSchema = z.object({
  fullName: z.string().trim().min(1, "Skriv inn navnet ditt").max(120),
  organizationName: z.string().trim().min(1, "Gi vertskapet et navn").max(120),
});

export async function updateAccount(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const { user, organizationId, role } = await requireMembership();
  const parsed = accountSchema.safeParse({
    fullName: formData.get("fullName"),
    organizationName: formData.get("organizationName"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  }
  const supabase = await createClient();
  const profile = await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("id", user.id);
  if (profile.error) return { ok: false, message: "Kunne ikke lagre navnet. Prøv igjen." };

  if (role !== "member") {
    const org = await supabase
      .from("organizations")
      .update({ name: parsed.data.organizationName })
      .eq("id", organizationId);
    if (org.error) return { ok: false, message: "Kunne ikke lagre vertskapet. Prøv igjen." };
  }
  refresh();
  return { ok: true };
}

// ─── Change email ────────────────────────────────────────────────────────

const emailSchema = z.object({ email: z.email("Skriv inn en gyldig e-postadresse").trim().toLowerCase() });

export async function changeEmail(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const { user } = await requireMembership();
  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  if (parsed.data.email === user.email) return { ok: false, message: "Det er allerede e-postadressen din." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email },
    { emailRedirectTo: `${await requestOrigin()}/auth/callback?next=/app/account` },
  );
  if (error) {
    if (error.code === "email_exists") return { ok: false, message: "Den e-postadressen er allerede i bruk." };
    console.error("changeEmail failed", error);
    return { ok: false, message: "Vi fikk ikke endret e-posten akkurat nå. Prøv igjen om litt." };
  }
  return { ok: true };
}

// ─── Delete account ──────────────────────────────────────────────────────

/**
 * Permanently deletes the user. Organisations where they are the only member
 * are deleted with everything in them (properties, guides, photos, guest
 * data); in shared organisations only their membership is removed.
 */
export async function deleteAccount(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const { user } = await requireMembership();
  const confirmation = String(formData.get("confirm") ?? "").trim().toLowerCase();
  if (!user.email || confirmation !== user.email.toLowerCase()) {
    return { ok: false, message: "Skriv inn e-postadressen din nøyaktig for å bekrefte." };
  }

  const admin = createAdminClient();
  const { data: memberships, error } = await admin
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id);
  if (error) return { ok: false, message: "Noe gikk galt. Prøv igjen om litt." };

  for (const { organization_id: orgId } of memberships ?? []) {
    const { count } = await admin
      .from("organization_members")
      .select("user_id", { count: "exact", head: true })
      .eq("organization_id", orgId);
    if ((count ?? 0) > 1) {
      await admin.from("organization_members").delete().eq("organization_id", orgId).eq("user_id", user.id);
      continue;
    }
    const [{ data: properties }, { data: photos }, { data: images }] = await Promise.all([
      admin.from("properties").select("id, slug").eq("organization_id", orgId),
      admin.from("property_photos").select("storage_path").eq("organization_id", orgId),
      admin.from("knowledge_items").select("image_path").eq("organization_id", orgId).not("image_path", "is", null),
    ]);
    const paths = [...(photos ?? []).map((p) => p.storage_path), ...(images ?? []).map((i) => i.image_path!)];
    if (paths.length) await admin.storage.from(PHOTO_BUCKET).remove(paths);
    const { error: deleteError } = await admin.from("organizations").delete().eq("id", orgId);
    if (deleteError) {
      console.error("deleteAccount: org delete failed", deleteError);
      return { ok: false, message: "Noe gikk galt. Ingenting er slettet ennå – prøv igjen." };
    }
    for (const property of properties ?? []) for (const tag of guideTags(property)) updateTag(tag);
  }

  const { error: userError } = await admin.auth.admin.deleteUser(user.id);
  if (userError) {
    console.error("deleteAccount: user delete failed", userError);
    return { ok: false, message: "Dataene dine er slettet, men innloggingen kunne ikke fjernes. Kontakt oss." };
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login?error=account-deleted");
}
