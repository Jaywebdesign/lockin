/*
 * LockIn service worker.
 *
 * Cache strategy:
 * - Precache the offline fallback, manifest and brand artwork on install.
 * - Cache-first for immutable Next.js build assets (/_next/static/) and public
 *   brand assets (/icons/, /mascot/). Those files are safe to cache.
 * - Network-only for page navigations, falling back to /offline.html when the
 *   network is unreachable. HTML is never cached because LockIn pages contain
 *   private, signed-in data.
 * - Everything else (auth callbacks, API routes, server actions) goes straight
 *   to the network.
 *
 * Bump CACHE_VERSION whenever the precached files or the strategy change.
 */
const CACHE_VERSION = "v1";
const STATIC_CACHE = `lockin-static-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/mascot/sidekick.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("lockin-static-") && key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return cached || Response.error();
      }),
    );
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/mascot/") ||
    url.pathname === "/manifest.webmanifest";

  if (!isStaticAsset) return;

  // Serve static assets from cache when available, otherwise fetch and cache.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});