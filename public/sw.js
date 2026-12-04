/*
 * Offline support for guest guides.
 *
 * Cabins often have poor coverage, so a guest who opened the guide once can
 * keep using it at the door. Scope is deliberately narrow:
 *   - /stay/* pages        → network first, saved copy when offline
 *   - /_next/static/*      → cache first (content-hashed, never changes)
 *   - photos (/_next/image, Supabase public storage) → cached, refreshed in background
 * Everything else — the host app, auth, API calls, POSTs — is left alone.
 */

const VERSION = "v1";
const PAGES = `guide-pages-${VERSION}`;
const STATIC = `guide-static-${VERSION}`;
const IMAGES = `guide-images-${VERSION}`;
const MAX_IMAGES = 80;
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, STATIC, IMAGES]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

function isGuidePage(url) {
  return url.origin === self.location.origin && (url.pathname.startsWith("/stay/") || url.pathname.startsWith("/s/"));
}
function isStatic(url) {
  return url.origin === self.location.origin && url.pathname.startsWith("/_next/static/");
}
function isImage(url) {
  return (
    (url.origin === self.location.origin && url.pathname.startsWith("/_next/image")) ||
    url.pathname.includes("/storage/v1/object/public/property-photos/")
  );
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT_MS)),
    ]);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    return new Response(
      `<!doctype html><html lang="nb"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
       <title>Offline</title><body style="font-family:system-ui,sans-serif;padding:2rem;max-width:32rem;margin:auto;color:#1c211f;background:#fbf8f3">
       <h1 style="font-weight:500">Ingen nettforbindelse</h1>
       <p>Guiden er ikke lagret på denne enheten ennå. Åpne den én gang med nett, så virker den også uten.</p>
       <p lang="en">You're offline and this guide hasn't been saved on this device yet. Open it once while online and it will work offline too.</p></body></html>`,
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(IMAGES);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then(async (response) => {
      if (response.ok || response.type === "opaque") {
        await cache.put(request, response.clone());
        await trim(IMAGES, MAX_IMAGES);
      }
      return response;
    })
    .catch(() => cached);
  return cached ?? refresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate" && isGuidePage(url)) event.respondWith(networkFirst(request));
  else if (isStatic(url)) event.respondWith(cacheFirst(request));
  else if (isImage(url)) event.respondWith(staleWhileRevalidate(request));
});

/**
 * The page sends the URLs it loaded before this worker took control (first
 * visit), so the guide works offline right away — not only from the second visit.
 */
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-guide") return;
  const { page, assets } = event.data;
  event.waitUntil(
    (async () => {
      const results = await Promise.allSettled([
        page ? caches.open(PAGES).then((c) => c.add(new Request(page, { credentials: "same-origin" }))) : null,
        ...assets.map(async (asset) => {
          const url = new URL(asset);
          if (isStatic(url)) return (await caches.open(STATIC)).add(asset);
          if (isImage(url)) return (await caches.open(IMAGES)).add(asset);
        }),
      ]);
      const ok = results.every((r) => r.status === "fulfilled");
      event.source?.postMessage({ type: "guide-cached", ok });
    })(),
  );
});

/* ─── Push notifications for hosts ───────────────────────────────────── */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: event.data ? event.data.text() : "Hostwell" };
  }
  const url = typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/app/notifications";
  event.waitUntil(
    self.registration.showNotification(data.title || "Hostwell", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: data.tag,
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/app", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((w) => new URL(w.url).pathname.startsWith("/app"));
      if (existing) {
        await existing.focus();
        return existing.navigate(target);
      }
      return self.clients.openWindow(target);
    })(),
  );
});
