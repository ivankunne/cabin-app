"use client";

import { Check, Copy, Wifi } from "lucide-react";
import { useState } from "react";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { useGuest } from "./guest-context";

export function WifiCard({ network, password }: { network: string; password: string | null }) {
  const { locale, track } = useGuest();
  const t = guestDictionary(locale);
  const [copied, setCopied] = useState(false);

  return (
    <div id="wifi" tabIndex={-1} className="col-span-2 scroll-mt-24 rounded-lg border border-border bg-surface p-4 outline-none focus-visible:ring-2 focus-visible:ring-brand">
      <p className="flex items-center gap-2 text-sm font-medium text-fg-muted">
        <Wifi className="size-4 text-brand" aria-hidden="true" /> {t.wifi}
      </p>
      <dl className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <dt className="text-xs text-fg-subtle">{t.network}</dt>
          <dd className="truncate font-mono text-base text-fg">{network}</dd>
        </div>
        {password && (
          <div className="min-w-0">
            <dt className="text-xs text-fg-subtle">{t.password}</dt>
            <dd className="font-mono text-base break-all text-fg select-all">{password}</dd>
          </div>
        )}
        {password && (
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(password);
                setCopied(true);
                track("copy_wifi");
                setTimeout(() => setCopied(false), 2000);
              } catch {
                // Clipboard blocked: the password is selectable as a fallback.
              }
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand transition-fast transition-colors hover:bg-brand-hover"
          >
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            <span aria-live="polite">{copied ? t.copied : t.copyPassword}</span>
          </button>
        )}
      </dl>
    </div>
  );
}
