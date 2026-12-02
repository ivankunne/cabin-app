export const GUEST_LOCALES = ["nb", "en"] as const;
export type GuestLocale = (typeof GUEST_LOCALES)[number];

export const GUEST_LOCALE_COOKIE = "guest_lang";

export function isGuestLocale(value: string | undefined | null): value is GuestLocale {
  return GUEST_LOCALES.includes(value as GuestLocale);
}

/**
 * Picks the guest-page interface language: an explicit choice (cookie) wins,
 * then Norwegian for Norwegian browsers, otherwise English — the safest
 * shared language for international visitors.
 */
export function resolveGuestLocale(
  cookie: string | undefined,
  acceptLanguage: string | null,
): GuestLocale {
  if (isGuestLocale(cookie)) return cookie;
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .filter((entry) => entry.tag && !Number.isNaN(entry.q))
    .sort((a, b) => b.q - a.q);
  const first = preferred[0]?.tag ?? "";
  return /^(nb|nn|no)\b/.test(first) ? "nb" : "en";
}
