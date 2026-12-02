"use server";

import { refresh } from "next/cache";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, uuid } from "@/lib/validation/common";

export async function setFeedbackResolved(feedbackId: string, resolved: boolean): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(feedbackId).success) return { ok: false, message: "Ugyldig tilbakemelding." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("guest_feedback")
    .update({ resolved_at: resolved ? new Date().toISOString() : null })
    .eq("id", feedbackId);
  if (error) return { ok: false, message: "Noe gikk galt. Prøv igjen om litt." };
  refresh();
  return { ok: true };
}
