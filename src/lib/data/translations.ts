import "server-only";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

/** Whether any of the place's guide entries has been translated. */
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
