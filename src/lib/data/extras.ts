import "server-only";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

/** A place's extras and the requests guests have made for them. */
export async function getExtrasOverview(propertyId: string) {
  await requireMembership();
  const supabase = await createClient();
  const [extras, requests] = await Promise.all([
    supabase
      .from("extras")
      .select("id, title, description, price_text, active, position")
      .eq("property_id", propertyId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("extra_requests")
      .select("id, extra_title, guest_name, contact, message, status, created_at, decided_at, stay_id, stays(guest_name, check_in, check_out)")
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  if (extras.error) throw extras.error;
  if (requests.error) throw requests.error;
  return { extras: extras.data, requests: requests.data };
}

export async function countExtras(propertyId: string): Promise<number> {
  await requireMembership();
  const supabase = await createClient();
  const { count } = await supabase.from("extras").select("id", { count: "exact", head: true }).eq("property_id", propertyId);
  return count ?? 0;
}
