"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const POLL_MS = 60_000;

/**
 * Bell with unread count. Polls every minute and whenever the tab regains
 * focus, so new guest/cleaner reports show up quickly without a reload.
 */
export function NotificationBell({ compact }: { compact?: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/host/notifications", { cache: "no-store" });
        if (res.ok && !cancelled) setCount(((await res.json()) as { count: number }).count);
      } catch {
        // offline or signed out — keep the last known count
      }
    };
    void load();
    const timer = setInterval(load, POLL_MS);
    const onFocus = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  const label = count > 0 ? `Varsler – ${count} uleste` : "Varsler";
  return (
    <Link
      href="/app/notifications"
      aria-label={label}
      className={cn(
        "relative flex items-center gap-2.5 rounded-md text-sm text-fg-muted transition-fast transition-colors hover:text-fg",
        compact ? "size-9 justify-center hover:bg-surface-sunken" : "min-h-9 px-2.5 py-1.5 hover:bg-surface-strong/60",
      )}
    >
      <Bell className="size-4" aria-hidden="true" />
      {!compact && <span className="flex-1">Varsler</span>}
      {count > 0 && (
        <span
          aria-hidden="true"
          className={cn(
            "flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-fg-inverse",
            compact && "absolute -top-0.5 -right-0.5 h-5",
          )}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
