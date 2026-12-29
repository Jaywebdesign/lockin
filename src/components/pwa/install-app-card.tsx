"use client";

import { useState } from "react";
import { CheckCircle2, Download, MonitorSmartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { promptInstall, useInstallState } from "@/lib/pwa/install";

import { InstallGuideDialog } from "./install-guide-dialog";

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

/** Settings card: install the PWA with one tap, or show device-specific guidance. */
export function InstallAppCard() {
  const state = useInstallState();
  const [guideOpen, setGuideOpen] = useState(false);

  async function handleInstall() {
    const outcome = await promptInstall();
    if (outcome === "unavailable") setGuideOpen(true);
  }

  return (
    <>
      <Card className={CARD}>
        <CardHeader className="flex flex-row items-start gap-3 space-y-0">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-2)_16%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_70%,var(--foreground))]">
            <MonitorSmartphone className="size-[18px]" />
          </span>
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold tracking-tight">Install LockIn</CardTitle>
            <CardDescription>Keep it a tap away on your phone, tablet, or computer.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {state.installed ? (
            <p className="flex items-center gap-2 rounded-2xl bg-primary/8 px-3.5 py-3 text-sm text-foreground ring-1 ring-primary/15">
              <CheckCircle2 className="size-4 shrink-0 text-primary" />
              LockIn is installed on this device.
            </p>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Install LockIn as an app for a full-screen window, a home-screen or dock
                icon, and a friendly offline page when the connection drops.
              </p>
              <Button
                type="button"
                className="h-10 w-full rounded-full"
                disabled={!state.ready}
                onClick={() => {
                  void handleInstall();
                }}
              >
                <Download className="size-4" />
                {state.canPrompt ? "Install app" : "How to install"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
      <InstallGuideDialog open={guideOpen} onOpenChange={setGuideOpen} ios={state.ios} />
    </>
  );
}