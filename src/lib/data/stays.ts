import "server-only";
import { connection } from "next/server";
import { requireMembership } from "@/lib/auth/dal";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Stay = Pick<
  Tables<"stays">,
  "id" | "token" | "guest_name" | "check_in" | "check_out" | "source" | "summary" | "notes" | "feed_id" | "ignored_at" | "arrival_eta" | "guest_count" | "messages_sent"
>;
export type CalendarFeed = Pick<Tables<"calendar_feeds">, "id" | "label" | "url" | "last_synced_at" | "last_error">;
export type OperationReport = Pick<
  Tables<"operation_reports">,
  "id" | "kind" | "message" | "photo_path" | "reporter_name" | "resolved_at" | "created_at"
>;

export function osloToday(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
}

/** Bookings that haven't ended (plus the last two weeks), calendar feeds and cleaner reports. */
export async function getStaysOverview(propertyId: string) {
  await connection();
  await requireMembership();
  const supabase = await createClient();
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
  const [stays, feeds, reports] = await Promise.all([
    supabase
      .from("stays")
      .select("id, token, guest_name, check_in, check_out, source, summary, notes, feed_id, ignored_at, arrival_eta, guest_count, messages_sent")
      .eq("property_id", propertyId)
      .gte("check_out", since)
      .order("check_in", { ascending: true })
      .limit(200),
    supabase
      .from("calendar_feeds")
      .select("id, label, url, last_synced_at, last_error")
      .eq("property_id", propertyId)
      .order("created_at", { ascending: true }),
    supabase
      .from("operation_reports")
      .select("id, kind, message, photo_path, reporter_name, resolved_at, created_at")
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  if (stays.error) throw stays.error;
  if (feeds.error) throw feeds.error;
  if (reports.error) throw reports.error;
  return { stays: stays.data satisfies Stay[], feeds: feeds.data satisfies CalendarFeed[], reports: reports.data satisfies OperationReport[] };
}
