"use client";

import { useState } from "react";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { promptInstall, useInstallState } from "@/lib/pwa/install";
import { cn } from "@/lib/utils";

import { InstallGuideDialog } from "./install-guide-dialog";

/**
 * Compact header control. It appears when the browser offers a native install
 * prompt (Chrome/Edge/Android) or on iOS where the Share-sheet guide is needed.
 */
export function InstallAppButton({ className }: { className?: string }) {
  const state = useInstallState();
  const [guideOpen, setGuideOpen] = useState(false);

  if (!state.ready || state.installed) return null;
  if (!state.canPrompt && !state.ios) return null;

  async function handleClick() {
    if (state.canPrompt) {
      const outcome = await promptInstall();
      if (outcome === "unavailable") setGuideOpen(true);
      return;
    }
    setGuideOpen(true);
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Install LockIn app"
        title={state.canPrompt ? "Install LockIn" : "How to install LockIn"}
        className={cn(
          "relative rounded-full text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          className,
        )}
        onClick={() => {
          void handleClick();
        }}
      >
        <Download className="size-[18px]" />
      </Button>
      <InstallGuideDialog open={guideOpen} onOpenChange={setGuideOpen} ios={state.ios} />
    </>
  );
}