"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors } from "@/lib/validation/common";

/** Only allow same-site redirects into the app after login. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return /^\/(app|preview)(\/[\w\-/]*)?$/.test(next) ? next : "/app";
}

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : siteUrl();
}

const credentialsSchema = z.object({
  email: z.email("Skriv inn en gyldig e-postadresse").trim().toLowerCase(),
  password: z.string().min(1, "Skriv inn passordet"),
});

export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { ok: false, message: "Du må bekrefte e-postadressen din først. Sjekk innboksen." };
    }
    if (error.code === "invalid_credentials") {
      return { ok: false, message: "Feil e-post eller passord." };
    }
    console.error("signIn failed", error);
    return { ok: false, message: "Vi fikk ikke logget deg inn akkurat nå. Prøv igjen om litt." };
  }

  redirect(safeNext(formData.get("next")));
}

const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Hva heter du?").max(120),
  email: z.email("Skriv inn en gyldig e-postadresse").trim().toLowerCase(),
  password: z
    .string()
    .min(10, "Passordet må ha minst 10 tegn")
    .max(72, "Passordet kan ha maks 72 tegn"),
});

export type SignUpResult = ActionResult<{ needsConfirmation: boolean; email: string }>;

export async function signUp(_prev: SignUpResult | null, formData: FormData): Promise<SignUpResult> {
  const parsed = signUpSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(safeNext(formData.get("next")))}`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { ok: false, message: "Det finnes allerede en konto med denne e-postadressen. Prøv å logge inn." };
    }
    if (error.code === "weak_password") {
      return { ok: false, message: "Passordet er for svakt. Velg et lengre eller mindre vanlig passord." };
    }
    console.error("signUp failed", error);
    return { ok: false, message: "Vi fikk ikke opprettet kontoen akkurat nå. Prøv igjen om litt." };
  }

  // Email confirmation disabled → we already have a session.
  if (data.session) redirect(safeNext(formData.get("next")));

  return { ok: true, data: { needsConfirmation: true, email: parsed.data.email } };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

const resetSchema = z.object({ email: z.email("Skriv inn en gyldig e-postadresse").trim().toLowerCase() });

export async function requestPasswordReset(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await requestOrigin()}/auth/callback?next=/app/account/password`,
  });
  if (error && error.status !== 429) console.error("requestPasswordReset failed", error);
  // Same response whether or not the account exists — no account enumeration.
  return { ok: true };
}

const newPasswordSchema = z.object({
  password: z.string().min(10, "Passordet må ha minst 10 tegn").max(72, "Passordet kan ha maks 72 tegn"),
});

export async function updatePassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene under.", fieldErrors: fieldErrors(parsed.error) };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { ok: false, message: "Velg et passord du ikke har brukt før." };
    }
    console.error("updatePassword failed", error);
    return { ok: false, message: "Vi fikk ikke endret passordet. Prøv igjen om litt." };
  }
  return { ok: true };
}
