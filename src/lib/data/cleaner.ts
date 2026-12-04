import "server-only";
import { cleanerViewSchema, CLEANER_TOKEN, type CleanerView } from "@/lib/domain/cleaner";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";

/** What the cleaner's link shows. Uncached: dates change with every booking. */
export async function getCleanerView(token: string): Promise<CleanerView | null> {
  if (!CLEANER_TOKEN.test(token)) return null;
  const { data, error } = await createPublicClient().rpc("get_cleaner_view", { p_token: token });
  if (error) throw error;
  return data ? cleanerViewSchema.parse(data) : null;
}

/** Property behind an enabled cleaner link (server-side writes only). */
export async function propertyForCleanerToken(token: string) {
  if (!CLEANER_TOKEN.test(token)) return null;
  const { data } = await createAdminClient()
    .from("properties")
    .select("id, organization_id, name")
    .eq("cleaner_token", token)
    .eq("cleaner_enabled", true)
    .maybeSingle();
  return data;
}
