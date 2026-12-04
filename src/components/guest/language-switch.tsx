"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { GUEST_LOCALE_COOKIE, GUEST_LOCALES, type GuestLocale, LOCALE_NAMES } from "@/lib/i18n/guest-locale";
import { cn } from "@/lib/utils";

/**
 * Language menu. Built on <details> so it works before JavaScript loads (and
 * offline); choosing a language remembers it in a cookie for later visits.
 */
export function LanguageSwitch({
  slug,
  stayToken,
  locale,
  locales = GUEST_LOCALES,
  preview,
  placement = "down",
}: {
  slug: string;
  stayToken?: string;
  /** Only languages the guide is fully available in. */
  locales?: readonly GuestLocale[];
  locale: GuestLocale;
  preview?: boolean;
  placement?: "down" | "up";
}) {
  // One language only: nothing to choose.
  if (locales.length <= 1) return null;
  return (
    <details className="group relative">
      <summary
        className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm text-fg transition-fast transition-colors hover:border-brand [&::-webkit-details-marker]:hidden"
        aria-label={`Språk / Language: ${LOCALE_NAMES[locale]}`}
      >
        <Globe className="size-4 text-fg-subtle" aria-hidden="true" />
        {LOCALE_NAMES[locale]}
        <ChevronDown className="size-3.5 text-fg-subtle transition-transform transition-fast group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul
        className={cn(
          "absolute right-0 z-(--z-overlay) min-w-40 rounded-md border border-border bg-surface p-1 shadow-md",
          placement === "up" ? "bottom-full mb-1.5" : "mt-1.5",
        )}
      >
        {locales.map((option) => (
          <li key={option}>
            <a
              lang={option}
              href={preview ? `?lang=${option}` : stayToken ? `/s/${stayToken}/${option}` : `/stay/${slug}/${option}`}
              aria-current={option === locale ? "true" : undefined}
              onClick={() => {
                document.cookie = `${GUEST_LOCALE_COOKIE}=${option}; path=/; max-age=31536000; samesite=lax`;
              }}
              className={cn(
                "flex min-h-10 items-center justify-between gap-3 rounded-sm px-3 text-sm text-fg hover:bg-surface-sunken",
                option === locale && "font-medium",
              )}
            >
              {LOCALE_NAMES[option]}
              {option === locale && <Check className="size-4 text-brand" aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
