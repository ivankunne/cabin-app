import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/database.types";

/**
 * Data Access Layer for identity. Every host-facing Server Component, Action
 * and Route Handler resolves the user here — never trusting the client or
 * the proxy's optimistic check.
 */

export type SessionUser = { id: string; email: string | null };

/** Verified user (JWT validated via getClaims) or null. Deduped per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Session validation reads the clock (token expiry), so it must run at
  // request time — never during prerendering or prefetch rendering.
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export type Membership = {
  user: SessionUser;
  organizationId: string;
  organizationName: string;
  role: Enums<"member_role">;
};

/**
 * The host's active organisation. Everyone gets their own at sign-up; with
 * team invites they can belong to several, and the one they last chose
 * (profiles.active_organization_id) is used — otherwise the first they joined.
 */
export const requireMembership = cache(async (): Promise<Membership> => {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ data: memberships, error }, { data: profile }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("organization_id, role, organizations(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("active_organization_id").eq("id", user.id).maybeSingle(),
  ]);
  // The organisation the host last chose, or the first one they joined.
  const data =
    memberships?.find((m) => m.organization_id === profile?.active_organization_id) ?? memberships?.[0] ?? null;

  if (error) throw error;
  // Valid session but no organisation: sign out properly, or the proxy would
  // bounce /login back to /app forever.
  if (!data) redirect("/auth/signout?reason=no-organization");

  return {
    user,
    organizationId: data.organization_id,
    organizationName: data.organizations?.name ?? "",
    role: data.role,
  };
});
