/** Shared helpers for bookings (stays) — pure, used on server and client. */

export type StayPhase = "past" | "active" | "upcoming";

/** Same window as get_stay_guide: from the day before arrival to the day after departure. */
export function stayPhase(checkIn: string, checkOut: string, today: string): StayPhase {
  if (today > checkOut) return "past";
  if (today >= checkIn) return "active";
  return "upcoming";
}

export function nights(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);
}

const day = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("nb-NO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** "12. des – 15. des" */
export function stayRange(checkIn: string, checkOut: string): string {
  return `${day.format(new Date(`${checkIn}T12:00:00Z`))} – ${day.format(new Date(`${checkOut}T12:00:00Z`))}`;
}

/** "fre. 12. des." */
export function stayDay(iso: string): string {
  return weekday.format(new Date(`${iso}T12:00:00Z`));
}
