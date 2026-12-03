export const GUEST_LOCALES = ["nb", "en", "de", "nl", "fr", "es"] as const;
export type GuestLocale = (typeof GUEST_LOCALES)[number];

export const GUEST_LOCALE_COOKIE = "guest_lang";

/** Names shown in the language switcher, each in its own language. */
export const LOCALE_NAMES: Record<GuestLocale, string> = {
  nb: "Norsk",
  en: "English",
  de: "Deutsch",
  nl: "Nederlands",
  fr: "Français",
  es: "Español",
};

export function isGuestLocale(value: string | undefined | null): value is GuestLocale {
  return GUEST_LOCALES.includes(value as GuestLocale);
}

/**
 * Picks the guest-page language: an explicit choice (cookie) wins, then the
 * browser's preferred language. Swedes and Danes read Norwegian comfortably,
 * so they get Norwegian; unsupported languages fall back to English.
 */
export function resolveGuestLocale(cookie: string | undefined, acceptLanguage: string | null): GuestLocale {
  if (isGuestLocale(cookie)) return cookie;
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .filter((entry) => entry.tag && !Number.isNaN(entry.q))
    .sort((a, b) => b.q - a.q);
  for (const { tag } of preferred) {
    const lang = tag.split("-")[0];
    if (["nb", "nn", "no", "sv", "da"].includes(lang)) return "nb";
    if (isGuestLocale(lang)) return lang;
  }
  return "en";
}
