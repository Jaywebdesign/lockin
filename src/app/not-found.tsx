import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function RootNotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="w-full max-w-md rounded-3xl bg-card/80 p-8 text-center ring-1 ring-border/70 soft-shadow">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="size-5" />
        </span>
        <p className="mt-4 text-xs font-medium tracking-[0.14em] text-primary uppercase">
          Page not found
        </p>
        <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
          This page took a wrong turn
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The link may be old, or the page may have moved. Let&apos;s get you back to
          something useful.
        </p>
        <Button asChild className="mt-6 h-11 rounded-full px-6">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </Button>
      </div>
    </main>
  );
}
