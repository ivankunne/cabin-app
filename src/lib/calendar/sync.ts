import "server-only";
import { notify } from "@/lib/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { type CalendarEvent, isAllowedCalendarUrl, isBooking, parseICal } from "./ical";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;
/** Bookings further ahead than this are ignored (calendars can list years). */
const HORIZON_DAYS = 400;

export type FeedRow = {
  id: string;
  property_id: string;
  organization_id: string;
  label: string;
  url: string;
  last_synced_at: string | null;
};

/** A problem the host can act on; its message is shown to them. */
class CalendarError extends Error {}

export type SyncResult =
  | { ok: true; added: number; updated: number; removed: number; duplicates: number }
  | { ok: false; error: string };

type Range = { start: string; end: string };

type ExistingStay = { id: string; external_uid: string | null; check_in: string; check_out: string };

/**
 * What a sync should do, decided without touching the network or database:
 * - new bookings overlapping a stay from another calendar (or added by hand)
 *   are duplicates — platforms that sync with each other export each other's
 *   bookings too (Booking.com shows Airbnb stays as "CLOSED"), and one place
 *   can't host two stays on the same night;
 * - new or moved bookings are written;
 * - future bookings that vanished from the calendar were cancelled.
 */
export function planSync({
  bookings,
  existing,
  elsewhere,
  today,
}: {
  bookings: CalendarEvent[];
  existing: ExistingStay[];
  elsewhere: Range[];
  today: string;
}) {
  const byUid = new Map(existing.map((s) => [s.external_uid, s]));
  const isNew = (b: CalendarEvent) => !byUid.has(b.uid);
  const duplicates = bookings.filter((b) => isNew(b) && elsewhere.some((o) => overlaps(o, { start: b.start, end: b.end })));
  const kept = bookings.filter((b) => !duplicates.includes(b));
  const changed = kept.filter((b) => {
    const prev = byUid.get(b.uid);
    return !prev || prev.check_in !== b.start || prev.check_out !== b.end;
  });
  const current = new Set(kept.map((b) => b.uid));
  const cancelled = existing.filter((s) => s.external_uid && !current.has(s.external_uid) && s.check_in > today);
  return { duplicates, changed, added: changed.filter(isNew).length, cancelled };
}

/** Two stays share at least one night. */
export function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && b.start < a.end;
}

function osloToday(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Fetches a calendar export. Only allow-listed booking platforms over HTTPS;
 * every redirect hop is checked against the same list, and the body is capped,
 * so this can't be used to reach anything else.
 */
export async function fetchCalendar(rawUrl: string): Promise<string> {
  let url = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isAllowedCalendarUrl(url)) throw new CalendarError("Lenken må være en kalenderlenke fra Airbnb, Booking.com, Vrbo eller Google.");
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: "text/calendar, text/plain;q=0.9, */*;q=0.1", "user-agent": "Hostwell-Calendar/1.0" },
      cache: "no-store",
    });
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      if (!next) throw new CalendarError("Kalenderen svarte med en ugyldig omdirigering.");
      url = new URL(next, url).toString();
      continue;
    }
    if (!res.ok) throw new CalendarError(`Kalenderen svarte med feil (${res.status}). Sjekk at lenken fortsatt er gyldig.`);
    if (!res.body) throw new CalendarError("Kalenderen var tom.");
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new CalendarError("Kalenderen er for stor.");
      }
      chunks.push(value);
    }
    const text = new TextDecoder().decode(Buffer.concat(chunks));
    if (!text.includes("BEGIN:VCALENDAR")) throw new CalendarError("Lenken ga ikke en kalender (iCal). Bruk eksportlenken som slutter på .ics.");
    return text;
  }
  throw new CalendarError("For mange omdirigeringer.");
}

/** Bookings worth keeping: real stays, not over, not years away. */
export function relevantBookings(events: CalendarEvent[], today = osloToday()): CalendarEvent[] {
  const from = addDays(today, -1);
  const until = addDays(today, HORIZON_DAYS);
  return events.filter((e) => isBooking(e) && e.end >= from && e.start <= until);
}

export async function syncFeed(feed: FeedRow): Promise<SyncResult> {
  const admin = createAdminClient();
  const today = osloToday();
  try {
    const bookings = relevantBookings(parseICal(await fetchCalendar(feed.url)), today);

    const [{ data: existing, error: readError }, { data: others, error: othersError }] = await Promise.all([
      admin.from("stays").select("id, external_uid, check_in, check_out").eq("feed_id", feed.id),
      // Stays from the host's other calendars (or added by hand) that are still relevant.
      admin
        .from("stays")
        .select("check_in, check_out, feed_id")
        .eq("property_id", feed.property_id)
        .is("ignored_at", null)
        .gte("check_out", addDays(today, -1)),
    ]);
    if (readError) throw readError;
    if (othersError) throw othersError;
    const elsewhere = (others ?? [])
      .filter((s) => s.feed_id !== feed.id)
      .map((s) => ({ start: s.check_in, end: s.check_out }));

    const { duplicates, changed, added, cancelled } = planSync({ bookings, existing: existing ?? [], elsewhere, today });
    if (changed.length > 0) {
      const { error } = await admin.from("stays").upsert(
        changed.map((b) => ({
          property_id: feed.property_id,
          organization_id: feed.organization_id,
          feed_id: feed.id,
          external_uid: b.uid,
          check_in: b.start,
          check_out: b.end,
          summary: b.summary || null,
          source: "ical" as const,
        })),
        { onConflict: "feed_id,external_uid" },
      );
      if (error) throw error;
    }

    if (cancelled.length > 0) {
      const { error } = await admin.from("stays").delete().in("id", cancelled.map((s) => s.id));
      if (error) throw error;
    }

    await admin.from("calendar_feeds").update({ last_synced_at: new Date().toISOString(), last_error: null }).eq("id", feed.id);

    // The first import is the host's own action; later ones are news.
    if (added > 0 && feed.last_synced_at) {
      await notify({
        organizationId: feed.organization_id,
        propertyId: feed.property_id,
        type: "calendar_new_stays",
        title: added === 1 ? `Ny booking fra ${feed.label}` : `${added} nye bookinger fra ${feed.label}`,
        body: "Hver booking har fått sin egen gjestelenke du kan sende.",
        link: `/app/properties/${feed.property_id}/stays`,
      });
    }
    return { ok: true, added, updated: changed.length - added, removed: cancelled.length, duplicates: duplicates.length };
  } catch (error) {
    let message = "Synkroniseringen feilet. Vi prøver igjen senere.";
    if (error instanceof CalendarError) message = error.message;
    else if (error instanceof Error && error.name === "TimeoutError") message = "Kalenderen svarte ikke i tide. Vi prøver igjen senere.";
    else console.error("calendar sync failed", feed.id, error);
    await admin.from("calendar_feeds").update({ last_error: message.slice(0, 500) }).eq("id", feed.id);
    await notify({
      organizationId: feed.organization_id,
      propertyId: feed.property_id,
      type: "calendar_sync_failed",
      title: `Kalenderen «${feed.label}» kunne ikke synkroniseres`,
      body: message,
      link: `/app/properties/${feed.property_id}/stays`,
      dedupeHours: 24,
    });
    return { ok: false, error: message };
  }
}

/** Scheduled sync of every feed, a few at a time. */
export async function syncAllFeeds(): Promise<{ feeds: number; failed: number }> {
  const admin = createAdminClient();
  const { data: feeds, error } = await admin
    .from("calendar_feeds")
    .select("id, property_id, organization_id, label, url, last_synced_at");
  if (error) throw error;
  let failed = 0;
  // One place's calendars run one after another, so two calendars can't both
  // add the same stay at the same moment; different places run in parallel.
  const byPlace = new Map<string, FeedRow[]>();
  for (const feed of feeds ?? []) byPlace.set(feed.property_id, [...(byPlace.get(feed.property_id) ?? []), feed]);
  const queue = [...byPlace.values()];
  const worker = async () => {
    for (let group = queue.shift(); group; group = queue.shift()) {
      for (const feed of group) {
        const result = await syncFeed(feed);
        if (!result.ok) failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return { feeds: feeds?.length ?? 0, failed };
}
