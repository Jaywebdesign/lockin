"use client";

import { useState } from "react";
import Image from "next/image";
import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

type MascotProps = {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  /** Decorative when a nearby message already carries the meaning. */
  decorative?: boolean;
};

const SIZES = {
  xs: "size-9",
  sm: "size-14",
  md: "size-24",
  lg: "size-36",
} as const;

const PIXELS = { xs: 36, sm: 56, md: 96, lg: 144 } as const;

/**
 * The LockIn sidekick slot.
 *
 * Drop the final artwork at `public/mascot/sidekick.png` (or set
 * NEXT_PUBLIC_MASCOT_URL) and it replaces the soft ambient placeholder
 * automatically — no other code changes needed. Until then (or if the image
 * fails to load) a gentle gradient blob stands in, so screens never show a
 * broken image.
 */
export function Mascot({ size = "md", className, decorative = true }: MascotProps) {
  const [failed, setFailed] = useState(false);
  const src = process.env.NEXT_PUBLIC_MASCOT_URL?.trim() || "/mascot/sidekick.png";
  const pixels = PIXELS[size];

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        SIZES[size],
        className,
      )}
    >
      {src && !failed ? (
        <Image
          src={src}
          alt={decorative ? "" : "LockIn sidekick"}
          width={pixels}
          height={pixels}
          unoptimized
          onError={() => setFailed(true)}
          className="relative z-10 size-full object-contain drop-shadow-[0_10px_22px_color-mix(in_oklab,var(--primary)_28%,transparent)]"
        />
      ) : (
        <span
          aria-hidden={decorative}
          role={decorative ? undefined : "img"}
          aria-label={decorative ? undefined : "LockIn sidekick"}
          className="relative flex size-full items-center justify-center rounded-[42%_58%_55%_45%/48%_42%_58%_52%] bg-gradient-to-br from-primary/75 via-primary/45 to-[color-mix(in_oklab,var(--chart-4)_55%,var(--primary))] text-white shadow-[0_14px_36px_-14px_color-mix(in_oklab,var(--primary)_70%,transparent)]"
        >
          <span className="absolute inset-1.5 rounded-[inherit] bg-white/15 blur-[2px]" />
          <Sparkles
            className={cn(
              "relative drop-shadow-sm",
              size === "xs" ? "size-4" : size === "sm" ? "size-6" : size === "md" ? "size-9" : "size-12",
            )}
            strokeWidth={1.6}
          />
        </span>
      )}
    </span>
  );
}

/** Small ambient line that pairs the sidekick with a quiet encouraging note. */
export function MascotNote({
  children,
  className,
  size = "xs",
}: {
  children: React.ReactNode;
  className?: string;
  size?: "xs" | "sm";
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 text-sm leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <Mascot size={size} />
      <span>{children}</span>
    </div>
  );
}
