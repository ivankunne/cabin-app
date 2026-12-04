import "server-only";
import { requireMembership } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type TeamMember = { userId: string; name: string | null; email: string | null; role: "owner" | "admin" | "member"; you: boolean };

/** Everyone in the host's organisation, and invitations not yet accepted. */
export async function getTeam() {
  const membership = await requireMembership();
  const supabase = await createClient();
  const [{ data: members, error }, { data: invites }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("user_id, role, created_at")
      .eq("organization_id", membership.organizationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("organization_invites")
      .select("id, email, role, token, created_at, expires_at")
      .eq("organization_id", membership.organizationId)
      .is("accepted_at", null)
      .order("created_at", { ascending: false }),
  ]);
  if (error) throw error;

  // Emails live in auth.users; only shown to people in the same organisation.
  const admin = createAdminClient();
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = await admin.from("profiles").select("id, full_name").in("id", ids);
  const team: TeamMember[] = await Promise.all(
    (members ?? []).map(async (m) => {
      const { data } = await admin.auth.admin.getUserById(m.user_id);
      return {
        userId: m.user_id,
        name: profiles?.find((p) => p.id === m.user_id)?.full_name ?? null,
        email: data.user?.email ?? null,
        role: m.role,
        you: m.user_id === membership.user.id,
      };
    }),
  );
  return { membership, team, invites: invites ?? [] };
}

/** All organisations the user belongs to (for switching). */
export async function listMyOrganizations() {
  const { user, organizationId } = await requireMembership();
  const supabase = await createClient();
  const { data } = await supabase
    .from("organization_members")
    .select("organization_id, organizations(name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  return (data ?? []).map((m) => ({
    id: m.organization_id,
    name: m.organizations?.name ?? "Vertskap",
    active: m.organization_id === organizationId,
  }));
}
