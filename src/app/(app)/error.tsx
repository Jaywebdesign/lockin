"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { Mascot } from "@/components/shared/mascot";
import { Button } from "@/components/ui/button";

/** Friendly recovery screen for unexpected errors inside the app shell. */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app:error]", error.message);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="w-full max-w-md rounded-3xl bg-card/80 p-8 ring-1 ring-border/70 soft-shadow">
        <Mascot size="md" className="mx-auto" />
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
          Something slipped out of place
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We couldn&apos;t load this screen. It&apos;s usually a brief connection blip — try
          again in a moment. Nothing you&apos;ve saved is lost.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={reset} className="h-11 rounded-full px-6">
            <RotateCcw className="size-4" />
            Try again
          </Button>
          <Button asChild variant="ghost" className="h-11 rounded-full px-6">
            <Link href="/dashboard">Back to Today</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
