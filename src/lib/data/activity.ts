import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { osloToday } from "./stays";

const AHEAD_DAYS = 7;
const OPEN_WINDOW_DAYS = 30;

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type ActivityStay = {
  id: string;
  property_id: string;
  token: string;
  guest_name: string | null;
  check_in: string;
  check_out: string;
  arrival_eta: string | null;
  guest_count: number | null;
  messages_sent: unknown;
};

/**
 * Everything across the organisation that needs the host's attention:
 * bookings this week, open problems from guests and cleaners, questions the
 * guide couldn't answer. Shared by the "I dag" page, sidebar and tabs.
 */
export const getOrgActivity = cache(async () => {
  await connection();
  const { organizationId } = await requireMembership();
  const supabase = await createClient();
  const today = osloToday();
  const until = addDays(today, AHEAD_DAYS);
  const openSince = new Date(Date.now() - OPEN_WINDOW_DAYS * 86_400_000).toISOString();

  const [stays, guestIssues, cleanerReports, unanswered, places, extraRequests] = await Promise.all([
    supabase
      .from("stays")
      .select("id, property_id, token, guest_name, check_in, check_out, arrival_eta, guest_count, messages_sent")
      .eq("organization_id", organizationId)
      .is("ignored_at", null)
      .gte("check_out", today)
      .lte("check_in", until)
      .order("check_in", { ascending: true })
      .limit(200),
    supabase
      .from("guest_feedback")
      .select("id, property_id, kind, message, context, photo_path, created_at")
      .eq("organization_id", organizationId)
      .in("kind", ["issue", "missing_info"])
      .is("resolved_at", null)
      .gte("created_at", openSince)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("operation_reports")
      .select("id, property_id, kind, message, photo_path, reporter_name, created_at")
      .eq("organization_id", organizationId)
      .in("kind", ["issue", "restock"])
      .is("resolved_at", null)
      .gte("created_at", openSince)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("guest_questions")
      .select("id, property_id, question, created_at")
      .eq("organization_id", organizationId)
      .eq("outcome", "unknown")
      .is("resolved_item_id", null)
      .gte("created_at", new Date(Date.now() - 14 * 86_400_000).toISOString())
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("properties")
      .select("id, name, slug, host_name, check_in_time, check_out_time, status")
      .eq("organization_id", organizationId),
    supabase
      .from("extra_requests")
      .select("id, property_id, extra_title, guest_name, contact, message, status, created_at, stays(guest_name, check_in, check_out)")
      .eq("organization_id", organizationId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  for (const r of [stays, guestIssues, cleanerReports, unanswered, places, extraRequests]) if (r.error) throw r.error;

  return {
    today,
    stays: stays.data! satisfies ActivityStay[],
    guestIssues: guestIssues.data!,
    cleanerReports: cleanerReports.data!,
    unanswered: unanswered.data!,
    places: places.data!,
    extraRequests: extraRequests.data!,
  };
});

export type PlaceCounts = {
  arrivalsToday: number;
  departuresToday: number;
  upcomingStays: number;
  openCleaning: number;
  openGuest: number;
  pendingExtras: number;
};

export const EMPTY_COUNTS: PlaceCounts = {
  arrivalsToday: 0,
  departuresToday: 0,
  upcomingStays: 0,
  openCleaning: 0,
  openGuest: 0,
  pendingExtras: 0,
};

/** Per-place badge counts for navigation (missing places have nothing pending). */
export async function getPlaceCounts(): Promise<Partial<Record<string, PlaceCounts>>> {
  const a = await getOrgActivity();
  const counts: Record<string, PlaceCounts> = {};
  const get = (id: string) =>
    (counts[id] ??= { ...EMPTY_COUNTS });
  for (const s of a.stays) {
    const c = get(s.property_id);
    if (s.check_in === a.today) c.arrivalsToday++;
    if (s.check_out === a.today) c.departuresToday++;
    if (s.check_in >= a.today) c.upcomingStays++;
  }
  for (const r of a.cleanerReports) get(r.property_id).openCleaning++;
  for (const f of a.guestIssues) get(f.property_id).openGuest++;
  for (const q of a.unanswered) get(q.property_id).openGuest++;
  for (const r of a.extraRequests) get(r.property_id).pendingExtras++;
  return counts;
}
