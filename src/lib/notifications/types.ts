import type { NotificationType } from "@/lib/supabase/database.types";

export type { NotificationType };

/** How each notification type behaves and reads (shared by server and UI). */
export const NOTIFICATION_META: Record<
  NotificationType,
  { label: string; urgent: boolean; tone: "danger" | "warning" | "info" | "success" }
> = {
  guest_issue: { label: "Gjest meldte et problem", urgent: true, tone: "danger" },
  guest_missing_info: { label: "Gjest savnet informasjon", urgent: false, tone: "warning" },
  guest_unanswered: { label: "Spørsmål uten svar", urgent: false, tone: "warning" },
  guest_low_rating: { label: "Lav vurdering", urgent: false, tone: "warning" },
  cleaner_done: { label: "Vask fullført", urgent: false, tone: "success" },
  cleaner_issue: { label: "Noe er ødelagt", urgent: true, tone: "danger" },
  cleaner_restock: { label: "Må fylles på", urgent: true, tone: "warning" },
  cleaner_note: { label: "Beskjed fra vaskehjelp", urgent: false, tone: "info" },
  calendar_new_stays: { label: "Nye bookinger", urgent: false, tone: "info" },
  calendar_sync_failed: { label: "Kalendersynk feilet", urgent: false, tone: "warning" },
  guest_arrival: { label: "Ankomsttid fra gjest", urgent: false, tone: "info" },
  extra_request: { label: "Bestilling fra gjest", urgent: false, tone: "success" },
};
