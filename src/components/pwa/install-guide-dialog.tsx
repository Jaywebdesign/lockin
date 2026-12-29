"use client";

import { Download, Monitor, Share, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const GUIDES = [
  {
    icon: Share,
    title: "iPhone & iPad (Safari)",
    steps: ["Tap the Share button in Safari's toolbar.", "Choose Add to Home Screen, then tap Add."],
  },
  {
    icon: Smartphone,
    title: "Android (Chrome, Edge, Samsung Internet)",
    steps: ["Open the browser menu (⋮).", "Choose Install app or Add to Home screen."],
  },
  {
    icon: Download,
    title: "Desktop (Chrome, Edge)",
    steps: [
      "Click the install icon in the address bar, or open the browser menu.",
      "Choose Install LockIn.",
    ],
  },
  {
    icon: Monitor,
    title: "Mac (Safari)",
    steps: ["Open the File menu and choose Add to Dock."],
  },
];

/** Platform-specific "add to home screen / dock" instructions for browsers without a native prompt. */
export function InstallGuideDialog({
  open,
  onOpenChange,
  ios = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ios?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border-0 bg-card p-6 ring-1 ring-border/70 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-lg font-semibold tracking-tight">Install LockIn</DialogTitle>
          <DialogDescription>
            {ios
              ? "Safari installs LockIn straight to your Home Screen — no app store needed."
              : "Add LockIn to your device so it opens full-screen like an app — no app store needed."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5">
          {GUIDES.map(({ icon: Icon, title, steps }) => (
            <div key={title} className="rounded-2xl bg-muted/50 p-3.5 ring-1 ring-border/60">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Icon className="size-4 shrink-0 text-primary" />
                {title}
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        <DialogFooter className="-mx-6 -mb-6 mt-1 flex-col-reverse gap-2 rounded-b-3xl border-t border-border/60 bg-muted/40 px-6 py-4 sm:flex-row sm:justify-end">
          <DialogClose asChild>
            <Button type="button" variant="outline" className="h-10 rounded-full bg-card/70 px-5">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}