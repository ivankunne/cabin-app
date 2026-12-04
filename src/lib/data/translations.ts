import "server-only";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

/** Whether any of the place's guide entries has been translated. */
/** Whether the signed-in host has turned on push notifications on any device. */
export async function hasPushDevice(): Promise<boolean> {
  const { user } = await requireMembership();
  const supabase = await createClient();
  const { count } = await supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  return (count ?? 0) > 0;
}

export async function hasTranslations(propertyId: string): Promise<boolean> {
  await requireMembership();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("knowledge_translations")
    .select("item_id", { count: "exact", head: true })
    .eq("property_id", propertyId);
  if (error) throw error;
  return (count ?? 0) > 0;
}
