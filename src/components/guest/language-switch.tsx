"use client";

import { GUEST_LOCALE_COOKIE, type GuestLocale } from "@/lib/i18n/guest-locale";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ slug, locale, preview }: { slug: string; locale: GuestLocale; preview?: boolean }) {
  const options: { value: GuestLocale; label: string }[] = [
    { value: "nb", label: "Norsk" },
    { value: "en", label: "English" },
  ];
  return (
    <div role="group" aria-label="Språk / Language" className="inline-flex rounded-full border border-border p-0.5">
      {options.map((option) => (
        <a
          key={option.value}
          lang={option.value}
          href={preview ? `?lang=${option.value}` : `/stay/${slug}/${option.value}`}
          aria-current={option.value === locale ? "true" : undefined}
          onClick={() => {
            document.cookie = `${GUEST_LOCALE_COOKIE}=${option.value}; path=/stay; max-age=31536000; samesite=lax`;
          }}
          className={cn(
            "rounded-full px-3 py-1 text-sm transition-fast transition-colors",
            option.value === locale ? "bg-fg text-fg-inverse" : "text-fg-muted hover:text-fg",
          )}
        >
          {option.label}
        </a>
      ))}
    </div>
  );
}
