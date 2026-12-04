"use server";

import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { brand } from "@/lib/brand";
import { feedbackEmail } from "@/lib/email/feedback-email";
import { sendEmail } from "@/lib/email/resend";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/validation/common";

const schema = z.object({
  message: z.string().trim().min(3, "Skriv litt mer, så vi forstår hva du mener.").max(4000, "Maks 4000 tegn"),
  page: z.string().max(300).optional(),
});

/** "Gi tilbakemelding": stored for the team, and emailed when email is set up. */
export async function sendHostFeedback(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const { user, organizationId, organizationName } = await requireMembership();
  const parsed = schema.safeParse({ message: formData.get("message"), page: formData.get("page") ?? undefined });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Sjekk meldingen." };

  const supabase = await createClient();
  const { error } = await supabase.from("host_feedback").insert({
    user_id: user.id,
    organization_id: organizationId,
    email: user.email,
    message: parsed.data.message,
    page: parsed.data.page ?? null,
  });
  if (error) {
    console.error("host feedback insert failed", error);
    return { ok: false, message: "Vi fikk ikke sendt meldingen. Prøv igjen, eller skriv til " + brand.contactEmail };
  }

  try {
    const email = feedbackEmail({
      siteUrl: siteUrl(),
      message: parsed.data.message,
      fromName: organizationName || user.email || "en vert",
      fromEmail: user.email,
      page: parsed.data.page ?? null,
    });
    await sendEmail({ to: brand.contactEmail, ...email, replyTo: user.email ?? undefined });
  } catch (mailError) {
    // Stored in the database either way; email is a convenience.
    console.error("host feedback email failed", mailError);
  }
  return { ok: true };
}
