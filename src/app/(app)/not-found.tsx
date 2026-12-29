import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Mascot } from "@/components/shared/mascot";
import { Button } from "@/components/ui/button";

export default function AppNotFound() {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="w-full max-w-md rounded-3xl bg-card/80 p-8 ring-1 ring-border/70 soft-shadow">
        <Mascot size="md" className="mx-auto" />
        <p className="mt-4 text-xs font-medium tracking-[0.14em] text-primary uppercase">
          Not found
        </p>
        <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The goal, task, or page you were looking for may have been deleted or moved.
        </p>
        <Button asChild className="mt-6 h-11 rounded-full px-6">
          <Link href="/dashboard">
            <ArrowLeft className="size-4" />
            Back to Today
          </Link>
        </Button>
      </div>
    </div>
  );
}
