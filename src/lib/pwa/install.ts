"use client";

import { useSyncExternalStore } from "react";

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type InstallState = {
  ready: boolean;
  canPrompt: boolean;
  installed: boolean;
  ios: boolean;
};

type WindowWithInstallPrompt = Window & {
  __lockinInstallPrompt?: BeforeInstallPromptEvent;
};

const SERVER_STATE: InstallState = {
  ready: false,
  canPrompt: false,
  installed: false,
  ios: false,
};

const listeners = new Set<() => void>();
let state: InstallState = SERVER_STATE;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listening = false;

function notify(next: Partial<InstallState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  const navigatorStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return navigatorStandalone || window.matchMedia("(display-mode: standalone)").matches;
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/i.test(ua) || iPadOs;
}

function capturePrompt(event: Event) {
  event.preventDefault();
  deferredPrompt = event as BeforeInstallPromptEvent;
  notify({ canPrompt: true, ready: true });
}

function markInstalled() {
  deferredPrompt = null;
  if (typeof window !== "undefined") {
    delete (window as WindowWithInstallPrompt).__lockinInstallPrompt;
  }
  notify({ canPrompt: false, installed: true, ready: true });
}

function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;

  // The inline head script may have caught the event before React hydrated.
  const captured = (window as WindowWithInstallPrompt).__lockinInstallPrompt;
  if (captured) deferredPrompt = captured;

  window.addEventListener("beforeinstallprompt", capturePrompt);
  window.addEventListener("appinstalled", markInstalled);

  const displayMode = window.matchMedia("(display-mode: standalone)");
  const onDisplayChange = () => notify({ installed: isStandalone() });
  if (typeof displayMode.addEventListener === "function") {
    displayMode.addEventListener("change", onDisplayChange);
  } else if (typeof displayMode.addListener === "function") {
    displayMode.addListener(onDisplayChange);
  }

  notify({
    ready: true,
    canPrompt: Boolean(deferredPrompt),
    installed: isStandalone(),
    ios: isIosDevice(),
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  listen();
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return SERVER_STATE;
}

/** Reactive install state for the header button and Settings card. */
export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Show the browser's native install prompt when one is available. */
export async function promptInstall(): Promise<InstallOutcome> {
  if (typeof window === "undefined") return "unavailable";
  listen();
  const event =
    deferredPrompt ?? (window as WindowWithInstallPrompt).__lockinInstallPrompt;
  if (!event) return "unavailable";

  deferredPrompt = null;
  delete (window as WindowWithInstallPrompt).__lockinInstallPrompt;
  notify({ canPrompt: false });

  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === "accepted") markInstalled();
    return choice.outcome;
  } catch {
    return "unavailable";
  }
}