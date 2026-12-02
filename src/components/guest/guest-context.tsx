"use client";

import { createContext, use, useEffect, useMemo } from "react";
import type { GuestLocale } from "@/lib/i18n/guest-locale";

/**
 * Per-browser anonymous session id (no cookies, no identity) used to group a
 * guest's questions and to count guide visits. Stored in localStorage so a
 * guest returning during the same stay keeps the same id.
 */
const SESSION_KEY = "guide_session";

function readSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing && /^[a-z0-9-]{8,64}$/.test(existing)) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

type GuestContextValue = {
  slug: string;
  locale: GuestLocale;
  preview: boolean;
  getSessionId: () => string;
  track: (type: "open_section" | "copy_wifi" | "open_assistant" | "call_host", target?: string) => void;
};

const GuestContext = createContext<GuestContextValue | null>(null);

export function GuestProvider({
  slug,
  locale,
  preview,
  children,
}: {
  slug: string;
  locale: GuestLocale;
  preview: boolean;
  children: React.ReactNode;
}) {
  const value = useMemo<GuestContextValue>(() => {
    let sessionId: string | null = null;
    const getSessionId = () => (sessionId ??= readSessionId());
    const send = (type: string, target?: string) => {
      if (preview) return;
      const body = JSON.stringify({ sessionId: getSessionId(), type, target: target?.slice(0, 100) });
      const url = `/api/guest/${slug}/events`;
      if (!navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) {
        void fetch(url, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
      }
    };
    return { slug, locale, preview, getSessionId, track: send };
  }, [slug, locale, preview]);

  // One "view" per session per day.
  useEffect(() => {
    if (preview) return;
    const key = `guide_viewed:${slug}:${new Date().toISOString().slice(0, 10)}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage unavailable — still count the view
    }
    const body = JSON.stringify({ sessionId: value.getSessionId(), type: "view" });
    navigator.sendBeacon?.(`/api/guest/${slug}/events`, new Blob([body], { type: "application/json" }));
  }, [slug, preview, value]);

  return <GuestContext value={value}>{children}</GuestContext>;
}

export function useGuest() {
  const ctx = use(GuestContext);
  if (!ctx) throw new Error("useGuest must be used inside GuestProvider");
  return ctx;
}
