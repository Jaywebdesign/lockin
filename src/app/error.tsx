"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[root:error]", error.message);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="w-full max-w-md rounded-3xl bg-card/80 p-8 text-center ring-1 ring-border/70 soft-shadow">
        <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
          Something went off track
        </p>
        <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
          We couldn&apos;t load this page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          It&apos;s usually a brief hiccup. Nothing you&apos;ve saved is lost — try again in a
          moment.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={reset} className="h-11 rounded-full px-6">
            <RotateCcw className="size-4" />
            Try again
          </Button>
          <Button asChild variant="ghost" className="h-11 rounded-full px-6">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
