"use client";

import { MessageCircle, Phone, Wifi, Wrench } from "lucide-react";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { cn } from "@/lib/utils";
import { useGuest } from "./guest-context";

/**
 * Always-there shortcuts at the bottom of the guide: ask, Wi-Fi, call the
 * host, report a problem — so guests never have to scroll to find them.
 */
export function GuestDock({ hasWifi, hostPhone }: { hasWifi: boolean; hostPhone: string | null }) {
  const { locale, track, setPanel } = useGuest();
  const t = guestDictionary(locale);

  const showWifi = () => {
    const card = document.getElementById("wifi");
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.focus({ preventScroll: true });
  };

  const small =
    "flex min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-xs font-medium text-fg-muted transition-fast transition-colors hover:bg-surface-sunken hover:text-fg sm:min-w-20";

  return (
    <nav
      aria-label={t.dockActions}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-(--z-sticky) px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto mx-auto flex h-16 max-w-(--container-guide) items-stretch gap-1 rounded-2xl border border-border bg-surface/95 p-1.5 shadow-lg backdrop-blur">
        <button
          type="button"
          onClick={() => {
            setPanel("assistant");
            track("open_assistant");
          }}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-brand px-4 text-left text-on-brand transition-fast transition-colors hover:bg-brand-hover"
        >
          <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block font-medium">{t.dockAsk}</span>
            <span className="hidden truncate text-xs opacity-80 sm:block">{t.askPlaceholder}</span>
          </span>
        </button>
        {hasWifi && (
          <button type="button" onClick={showWifi} className={small}>
            <Wifi className="size-5" aria-hidden="true" />
            {t.wifi}
          </button>
        )}
        {hostPhone && (
          <a href={`tel:${hostPhone.replace(/\s/g, "")}`} onClick={() => track("call_host")} className={small}>
            <Phone className="size-5" aria-hidden="true" />
            {t.call}
          </a>
        )}
        <button type="button" onClick={() => setPanel("report")} className={cn(small)}>
          <Wrench className="size-5" aria-hidden="true" />
          {t.dockReport}
        </button>
      </div>
    </nav>
  );
}
