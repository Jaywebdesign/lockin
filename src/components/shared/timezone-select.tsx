"use client";

import { useMemo } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Native select grouped by region. Native controls stay keyboard- and
 * mobile-friendly for the long IANA timezone list.
 */
export function TimezoneSelect({
  id,
  value,
  onChange,
  timezones,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  timezones: string[];
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const groups = useMemo(() => {
    const all = new Set(timezones);
    all.add("UTC");
    if (value) all.add(value);

    const map = new Map<string, string[]>();
    for (const zone of [...all].sort((a, b) => a.localeCompare(b))) {
      const [region] = zone.split("/");
      const key = zone.includes("/") ? region : "Other";
      const list = map.get(key) ?? [];
      list.push(zone);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [timezones, value]);

  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-input bg-card/80 px-3.5 pr-10 text-base text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30 md:text-sm",
          className,
        )}
      >
        {value ? null : <option value="">Choose a timezone</option>}
        {groups.map(([region, zones]) => (
          <optgroup key={region} label={region}>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replace(/_/g, " ")}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
