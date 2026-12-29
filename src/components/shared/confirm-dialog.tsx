"use client";

import { useTransition } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ActionState } from "@/lib/actions";
import { cn } from "@/lib/utils";

/**
 * Controlled confirmation dialog for destructive (or sensitive) actions.
 * Calls the provided Server Action, toasts the result, and closes on success.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  pendingLabel,
  onConfirm,
  destructive = true,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  pendingLabel?: string;
  onConfirm: () => Promise<ActionState | void>;
  destructive?: boolean;
  onSuccess?: () => void;
}) {
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      const result = await onConfirm();
      if (result?.status === "error") {
        toast.error(result.message ?? "That didn't work. Please try again.");
        return;
      }
      if (result?.status === "success") {
        toast.success(result.message ?? "Done.");
      }
      onOpenChange(false);
      onSuccess?.();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <DialogContent className="rounded-3xl border-0 bg-card p-6 ring-1 ring-border/70 sm:max-w-md">
        <DialogHeader className="gap-2.5">
          <span
            className={cn(
              "flex size-11 items-center justify-center rounded-2xl",
              destructive
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary",
            )}
          >
            <TriangleAlert className="size-5" />
          </span>
          <DialogTitle className="text-lg font-semibold tracking-tight">{title}</DialogTitle>
          <DialogDescription className="leading-relaxed">{description}</DialogDescription>
        </DialogHeader>

        <DialogFooter className="-mx-6 -mb-6 mt-2 flex-col-reverse gap-2 rounded-b-3xl border-t border-border/60 bg-muted/40 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            className="h-10 rounded-full"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            className="h-10 rounded-full px-5"
            disabled={pending}
            onClick={run}
          >
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {pending ? (pendingLabel ?? "Working…") : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
