import "server-only";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export async function listNotifications(limit = 60) {
  const { organizationId } = await requireMembership();
  const supabase = await createClient();
  const [notifications, properties] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase.from("properties").select("id, name").eq("organization_id", organizationId),
  ]);
  if (notifications.error) throw notifications.error;
  const names = new Map((properties.data ?? []).map((p) => [p.id, p.name]));
  return notifications.data.map((n) => ({ ...n, propertyName: n.property_id ? (names.get(n.property_id) ?? null) : null }));
}

export async function countUnread(): Promise<number> {
  const { organizationId } = await requireMembership();
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .is("read_at", null);
  return count ?? 0;
}
