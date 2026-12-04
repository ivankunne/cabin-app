"use client";

import { createContext, use, useEffect, useMemo, useState, useSyncExternalStore } from "react";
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
  /** Set on a booking's stay link; the assistant then answers from that stay's guide. */
  stayToken?: string;
  locale: GuestLocale;
  preview: boolean;
  getSessionId: () => string;
  track: (type: "open_section" | "copy_wifi" | "open_assistant" | "call_host", target?: string) => void;
  /** The guide has been stored on this device for offline use. */
  savedOffline: boolean;
  /** Which overlay is open — the dock, the page and the overlays share it. */
  panel: GuestPanel;
  setPanel: (panel: GuestPanel) => void;
};

export type GuestPanel = "assistant" | "report" | null;

const GuestContext = createContext<GuestContextValue | null>(null);

export function GuestProvider({
  slug,
  stayToken,
  locale,
  preview,
  children,
}: {
  slug: string;
  stayToken?: string;
  locale: GuestLocale;
  preview: boolean;
  children: React.ReactNode;
}) {
  const base = useMemo<Omit<GuestContextValue, "savedOffline" | "panel" | "setPanel">>(() => {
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
    return { slug, stayToken, locale, preview, getSessionId, track: send };
  }, [slug, stayToken, locale, preview]);

  const savedOffline = useOfflineGuide(preview);
  const [panel, setPanel] = useState<GuestPanel>(null);
  const value = useMemo<GuestContextValue>(() => ({ ...base, savedOffline, panel, setPanel }), [base, savedOffline, panel]);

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
    const body = JSON.stringify({ sessionId: base.getSessionId(), type: "view" });
    navigator.sendBeacon?.(`/api/guest/${slug}/events`, new Blob([body], { type: "application/json" }));
  }, [slug, preview, base]);

  return <GuestContext value={value}>{children}</GuestContext>;
}

export function useGuest() {
  const ctx = use(GuestContext);
  if (!ctx) throw new Error("useGuest must be used inside GuestProvider");
  return ctx;
}

/**
 * Registers the service worker that keeps the guide usable without network,
 * and hands it everything this page already loaded (so even the first visit
 * is saved). Returns true once the guide is stored on the device.
 */
function useOfflineGuide(preview: boolean): boolean {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    // Not in development: cached scripts would hide code changes while working locally.
    if (preview || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "guide-cached" && !cancelled) setSaved(Boolean(event.data.ok));
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const assets = performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((name) => /\/_next\/(static|image)|\/storage\/v1\/object\/public\//.test(name));
        registration.active?.postMessage({ type: "cache-guide", page: location.href, assets });
      })
      .catch((error) => console.warn("Offline support unavailable", error));
    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, [preview]);
  return saved;
}

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/** Live online/offline status (always "online" during server rendering). */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}
