"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { QuickAdd } from "@/components/layout/quick-add";
import { UserMenu } from "@/components/layout/user-menu";
import {
  NAV_ITEMS,
  findNavItem,
  isNavActive,
  type NavItem,
} from "@/components/layout/nav-items";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/domain";

function MobileNavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-[11px] font-medium transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-xl transition-colors",
          active ? "bg-primary/10" : "bg-transparent",
        )}
      >
        <Icon className="size-[18px]" />
      </span>
      {item.shortLabel ?? item.label}
    </Link>
  );
}

/**
 * Authenticated application frame:
 * - desktop: soft sidebar with all sections
 * - mobile: compact top bar + bottom navigation with a raised centre "+"
 */
export function AppShell({
  profile,
  email,
  children,
}: {
  profile: Profile;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const name = profile.full_name;

  const leftItems = NAV_ITEMS.filter((item) =>
    ["/dashboard", "/goals"].includes(item.href),
  );
  const rightItems = NAV_ITEMS.filter((item) => ["/tasks", "/habits"].includes(item.href));

  // Feedback for the quick-add button is handled by its menu; this helper keeps
  // the nav config referenced for popover titles.
  const current = NAV_ITEMS.find((item) => isNavActive(pathname, item.href)) ?? findNavItem("/dashboard");

  return (
    <div className="flex flex-1 flex-col" data-section={current?.href}>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[264px] lg:flex-col lg:p-5">
        <div className="flex h-full flex-col rounded-[2rem] border border-border/60 bg-card/70 p-4 shadow-[0_30px_80px_-48px_color-mix(in_oklab,var(--primary)_55%,transparent)] backdrop-blur-xl">
          <div className="px-2 py-1.5">
            <Logo href="/dashboard" />
          </div>

          <nav aria-label="Primary" className="mt-6 flex flex-1 flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/[0.08] text-foreground"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-xl transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-8px_color-mix(in_oklab,var(--primary)_75%,transparent)]"
                        : "bg-muted/60 text-muted-foreground group-hover:bg-background group-hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 space-y-3">
            <div className="rounded-2xl bg-gradient-to-br from-primary/[0.12] via-card to-[color-mix(in_oklab,var(--chart-4)_10%,var(--card))] p-4 ring-1 ring-border/60">
              <p className="text-sm font-medium text-foreground">One day at a time.</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Small, consistent steps add up faster than big bursts.
              </p>
              <Button asChild size="sm" className="mt-3 h-8 w-full rounded-full text-xs">
                <Link href="/tasks?new=1">
                  <Plus className="size-3.5" />
                  Add a task
                </Link>
              </Button>
            </div>
            <UserMenu name={name} email={email} />
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col lg:pl-[264px]">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border/50 bg-background/70 px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur-xl lg:hidden">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-0.5">
            <InstallAppButton />
            <ThemeToggle />
            <NotificationsBell />
            <UserMenu name={name} email={email} compact />
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-6 lg:pb-14">
          <div className="mb-3 hidden items-center justify-end gap-1 lg:flex">
            <InstallAppButton />
            <ThemeToggle />
            <NotificationsBell />
          </div>
          <main className="flex-1">{children}</main>
        </div>
      </div>

      {/* Mobile bottom navigation with raised centre action */}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-md items-end gap-1 rounded-[1.9rem] border border-border/60 bg-card/90 px-2 pt-2 pb-2 shadow-[0_24px_60px_-24px_color-mix(in_oklab,var(--primary)_55%,black)] backdrop-blur-xl">
          {leftItems.map((item) => (
            <MobileNavLink key={item.href} item={item} active={isNavActive(pathname, item.href)} />
          ))}
          <div className="relative -mt-10 flex w-16 shrink-0 flex-col items-center justify-end">
            <QuickAdd
              side="top"
              align="center"
              className="size-14 rounded-full shadow-[0_16px_36px_-12px_color-mix(in_oklab,var(--primary)_85%,transparent)]"
            />
            <span className="mt-1 text-[10px] font-medium text-muted-foreground">Add</span>
          </div>
          {rightItems.map((item) => (
            <MobileNavLink key={item.href} item={item} active={isNavActive(pathname, item.href)} />
          ))}
        </div>
      </nav>
    </div>
  );
}
