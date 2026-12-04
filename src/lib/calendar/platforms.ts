/**
 * Booking platforms hosts connect, with short how-to steps for finding the
 * calendar export link. Menus change now and then, so steps stay general.
 */
export type PlatformKey = "airbnb" | "booking" | "vrbo" | "google" | "other";

export type Platform = {
  key: PlatformKey;
  name: string;
  /** Brand-neutral accent for the little badge (no logos). */
  tone: string;
  steps: string[];
  placeholder: string;
  /** Something worth knowing about this platform's calendar. */
  note?: string;
};

export const PLATFORMS: Platform[] = [
  {
    key: "airbnb",
    name: "Airbnb",
    tone: "bg-accent-soft text-accent",
    steps: [
      "Åpne Airbnb, gå til Kalender og velg stedet.",
      "Trykk Tilgjengelighet, og deretter Koble til kalendere.",
      "Velg Eksporter kalender og kopier lenken.",
    ],
    placeholder: "https://www.airbnb.no/calendar/ical/…",
  },
  {
    key: "booking",
    name: "Booking.com",
    tone: "bg-brand-soft text-brand",
    steps: [
      "Logg inn på Extranet hos Booking.com.",
      "Gå til Priser og tilgjengelighet → Synkroniser kalendere.",
      "Velg Eksporter kalender og kopier lenken.",
    ],
    placeholder: "https://admin.booking.com/hotel/hoteladmin/ical.html?t=…",
    note: "Booking.com tar også med datoer du har stengt selv. Dukker de opp som bookinger, velger du ··· → «Ikke en booking» på dem.",
  },
  {
    key: "vrbo",
    name: "Vrbo",
    tone: "bg-warning-soft text-warning",
    steps: [
      "Åpne Kalender for stedet hos Vrbo.",
      "Velg Importer og eksporter.",
      "Trykk Eksporter kalender og kopier lenken.",
    ],
    placeholder: "https://www.vrbo.com/icalendar/…",
  },
  {
    key: "google",
    name: "Google Kalender",
    tone: "bg-success-soft text-success",
    steps: [
      "Åpne Google Kalender på en datamaskin.",
      "Gå til innstillingene for kalenderen med bookingene.",
      "Kopier Hemmelig adresse i iCal-format.",
    ],
    placeholder: "https://calendar.google.com/calendar/ical/…/basic.ics",
  },
  {
    key: "other",
    name: "Annet",
    tone: "bg-surface-sunken text-fg-muted",
    steps: [
      "Finn «Eksporter kalender» eller «iCal-lenke» i bookingsystemet.",
      "Kopier lenken – den slutter ofte på .ics.",
    ],
    placeholder: "https://…/kalender.ics",
  },
];

export function platformByKey(key: PlatformKey): Platform {
  return PLATFORMS.find((p) => p.key === key) ?? PLATFORMS[PLATFORMS.length - 1];
}

/** Recognises the platform from a pasted link, so the host doesn't have to say. */
export function detectPlatform(raw: string): PlatformKey | null {
  try {
    const host = new URL(raw.trim()).hostname;
    if (/(^|\.)airbnb\./.test(host)) return "airbnb";
    if (/(^|\.)booking\.com$/.test(host)) return "booking";
    if (/(^|\.)(vrbo|homeaway)\.com$/.test(host)) return "vrbo";
    if (host === "calendar.google.com") return "google";
    return "other";
  } catch {
    return null;
  }
}
