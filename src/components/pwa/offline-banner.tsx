"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

/** A quiet strip shown while the device has no network connection. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <span className="flex items-center gap-2 rounded-full border border-border/60 bg-card/95 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-[0_16px_40px_-20px_color-mix(in_oklab,var(--primary)_55%,black)] backdrop-blur-xl">
        <WifiOff className="size-3.5 text-primary" />
        You&rsquo;re offline &mdash; reconnect to load and save changes.
      </span>
    </div>
  );
}