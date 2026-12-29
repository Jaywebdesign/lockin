"use client";

import { useEffect } from "react";

/**
 * Registers the offline service worker in production. Registration is skipped in
 * development so hot-reload chunks never get stuck behind the cache.
 */
export function PwaManager() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error: unknown) => {
        console.warn("[pwa] Service worker registration failed", error);
      });
  }, []);

  return null;
}