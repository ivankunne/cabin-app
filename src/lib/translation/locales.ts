import type { GuestLocale } from "@/lib/i18n/guest-locale";

/** Guest languages host content is translated into, with DeepL target codes. */
export const TRANSLATION_TARGETS = {
  en: "EN-GB",
  de: "DE",
  nl: "NL",
  fr: "FR",
  es: "ES",
} as const satisfies Partial<Record<GuestLocale, string>>;

export type TranslationLocale = keyof typeof TRANSLATION_TARGETS;
export const TRANSLATION_LOCALES = Object.keys(TRANSLATION_TARGETS) as [TranslationLocale, ...TranslationLocale[]];

/** Host-facing (Norwegian) names of the translation languages. */
export const TRANSLATION_LOCALE_LABELS: Record<TranslationLocale, string> = {
  en: "Engelsk",
  de: "Tysk",
  nl: "Nederlandsk",
  fr: "Fransk",
  es: "Spansk",
};
