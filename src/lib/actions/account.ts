"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors } from "@/lib/validation/common";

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
