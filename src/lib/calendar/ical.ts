/**
 * Minimal iCalendar (RFC 5545) reader for booking-platform exports
 * (Airbnb, Booking.com, Vrbo, Google). Only what we need: all-day or timed
 * VEVENTs with UID, start/end date and summary.
 */

export type CalendarEvent = {
  uid: string;
  /** YYYY-MM-DD (local date of arrival) */
  start: string;
  /** YYYY-MM-DD (departure — iCal DTEND for all-day events is exclusive, i.e. the checkout day) */
  end: string;
  summary: string;
  description: string;
};

function unfold(text: string): string[] {
  // Lines starting with a space or tab continue the previous line.
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function unescapeText(value: string): string {
  return value.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
}

/** DTSTART;VALUE=DATE:20261205 or DTSTART:20261205T150000Z → 2026-12-05 (Oslo date for UTC times). */
export function parseDate(raw: string): string | null {
  const m = raw.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (!h || !z) return `${y}-${mo}-${d}`;
  const utc = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  return utc.toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
}

export function parseICal(text: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  let current: Partial<CalendarEvent> | null = null;
  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current?.uid && current.start) {
        events.push({
          uid: current.uid,
          start: current.start,
          end: current.end && current.end >= current.start ? current.end : current.start,
          summary: current.summary ?? "",
          description: current.description ?? "",
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const name = line.slice(0, colon).split(";")[0].toUpperCase();
    const value = line.slice(colon + 1).trim();
    if (name === "UID") current.uid = value.slice(0, 500);
    else if (name === "DTSTART") current.start = parseDate(value) ?? undefined;
    else if (name === "DTEND") current.end = parseDate(value) ?? undefined;
    else if (name === "SUMMARY") current.summary = unescapeText(value).slice(0, 200);
    else if (name === "DESCRIPTION") current.description = unescapeText(value).slice(0, 1000);
  }
  return events;
}

/**
 * Airbnb exports manual blocks as "Airbnb (Not available)" and Vrbo as
 * "Blocked" — those aren't bookings. Booking.com marks every stay "CLOSED -
 * Not available", so those are kept.
 */
export function isBooking(event: CalendarEvent): boolean {
  const summary = event.summary.trim().toLowerCase();
  if (summary === "airbnb (not available)") return false;
  if (summary === "blocked" || summary === "unavailable") return false;
  return true;
}

/** Hosts we fetch calendars from. Anything else is rejected (no open proxy). */
const ALLOWED_HOSTS = [
  /(^|\.)airbnb\.(com|no|se|dk|fi|de|nl|fr|es|it|at|ch|be|ie|pl|pt|ca|co\.uk|com\.au)$/,
  /(^|\.)booking\.com$/,
  /(^|\.)vrbo\.com$/,
  /(^|\.)homeaway\.com$/,
  /^calendar\.google\.com$/,
  /^outlook\.(office365|live)\.com$/,
  /(^|\.)icloud\.com$/,
  /(^|\.)hostaway\.com$/,
  /(^|\.)smoobu\.com$/,
];

export function isAllowedCalendarUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password && ALLOWED_HOSTS.some((re) => re.test(url.hostname));
  } catch {
    return false;
  }
}
