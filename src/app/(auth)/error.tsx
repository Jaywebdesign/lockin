"use client";

import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function AuthError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="w-full rounded-3xl bg-card/80 p-7 text-center ring-1 ring-border/70 soft-shadow">
      <h1 className="text-lg font-semibold tracking-tight text-foreground">
        This form didn&apos;t load
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        A quick retry usually fixes it.
      </p>
      <Button type="button" onClick={reset} className="mt-5 h-11 rounded-full px-6">
        <RotateCcw className="size-4" />
        Try again
      </Button>
    </div>
  );
}
