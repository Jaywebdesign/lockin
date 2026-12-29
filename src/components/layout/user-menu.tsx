"use client";

import { useTransition } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Settings } from "lucide-react";

import { signOutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initials(name: string | null, email: string): string {
  const trimmed = (name ?? "").trim();
  if (trimmed) {
    const parts = trimmed.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "L";
  }
  return (email[0] ?? "L").toUpperCase();
}

export function UserMenu({
  name,
  email,
  compact = false,
}: {
  name: string | null;
  email: string;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const displayName = name?.trim() || "Your account";
  const badge = (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/90 to-[color-mix(in_oklab,var(--primary)_50%,var(--chart-4))] text-[11px] font-semibold text-primary-foreground">
      {initials(name, email)}
    </span>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {compact ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-muted/70"
            aria-label="Account menu"
          >
            {badge}
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="h-auto w-full justify-start gap-2.5 rounded-2xl px-2 py-2 text-left hover:bg-muted/70"
          >
            {badge}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {displayName}
              </span>
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {email}
              </span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side={compact ? "bottom" : "top"}
        sideOffset={10}
        className="w-60 rounded-2xl p-1.5"
      >
        <DropdownMenuLabel className="px-2 py-1.5">
          <span className="block truncate text-sm font-medium text-foreground">{displayName}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="rounded-xl px-2 py-2">
          <Link href="/settings">
            <Settings />
            Settings & preferences
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          className="rounded-xl px-2 py-2"
          onSelect={(event) => {
            event.preventDefault();
            startTransition(async () => {
              await signOutAction();
            });
          }}
        >
          <LogOut />
          {pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
