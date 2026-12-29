"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import {
  Bell,
  CheckCheck,
  ListTodo,
  LoaderCircle,
  Repeat,
  Sparkles,
  Target,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  dismissNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { timeAgo } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { AppNotification, NotificationType } from "@/types/domain";

type Feed = { notifications: AppNotification[]; unreadCount: number };

const TYPE_META: Record<NotificationType, { icon: LucideIcon; className: string }> = {
  task: { icon: ListTodo, className: "bg-primary/10 text-primary" },
  habit: { icon: Repeat, className: "bg-[color-mix(in_oklab,var(--chart-4)_14%,transparent)] text-[color:var(--chart-4)]" },
  goal: { icon: Target, className: "bg-[color-mix(in_oklab,var(--chart-3)_18%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_70%,var(--foreground))]" },
  system: { icon: Sparkles, className: "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:var(--chart-2)]" },
};

/**
 * Notification centre: in-app reminders, milestones, and system nudges.
 * The feed is loaded from /api/notifications, which also creates due
 * reminder records idempotently (see syncReminderNotifications).
 */
export function NotificationsBell() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as Feed;
      setFeed(data);
    } catch {
      // Offline or interrupted request: keep whatever feed we already have.
    }
  }, []);

  // Refresh the feed when the user navigates. State is set from the async
  // callback (never synchronously), so there is no cascading render.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<Feed>) : null))
      .then((data) => {
        if (!cancelled && data) setFeed(data);
      })
      .catch(() => {
        // Keep whatever feed we already have.
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  function openBell() {
    setOpen(true);
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }

  const unread = feed?.unreadCount ?? 0;
  const notifications = feed?.notifications ?? [];

  function markRead(notification: AppNotification) {
    if (notification.read_at) return;
    const readAt = new Date().toISOString();
    setFeed((previous) =>
      previous
        ? {
            unreadCount: Math.max(0, previous.unreadCount - 1),
            notifications: previous.notifications.map((item) =>
              item.id === notification.id ? { ...item, read_at: readAt } : item,
            ),
          }
        : previous,
    );
    startTransition(async () => {
      const result = await markNotificationReadAction({ id: notification.id });
      if (result.status === "error") {
        toast.error(result.message ?? "Couldn't update that notification.");
        void load();
      }
    });
  }

  function dismiss(notification: AppNotification) {
    setFeed((previous) =>
      previous
        ? {
            unreadCount: notification.read_at
              ? previous.unreadCount
              : Math.max(0, previous.unreadCount - 1),
            notifications: previous.notifications.filter((item) => item.id !== notification.id),
          }
        : previous,
    );
    startTransition(async () => {
      const result = await dismissNotificationAction({ id: notification.id });
      if (result.status === "error") {
        toast.error(result.message ?? "Couldn't dismiss that notification.");
        void load();
      }
    });
  }

  function markAllRead() {
    if (unread === 0) return;
    const readAt = new Date().toISOString();
    setFeed((previous) =>
      previous
        ? {
            unreadCount: 0,
            notifications: previous.notifications.map((item) =>
              item.read_at ? item : { ...item, read_at: readAt },
            ),
          }
        : previous,
    );
    startTransition(async () => {
      const result = await markAllNotificationsReadAction();
      if (result.status === "error") {
        toast.error(result.message ?? "Couldn't mark everything as read.");
        void load();
      }
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
        onClick={openBell}
        className="relative rounded-full text-muted-foreground hover:bg-muted/70 hover:text-foreground"
      >
        <Bell className="size-[18px]" />
        {unread > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground ring-2 ring-background">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-full gap-0 border-0 bg-card/95 p-0 backdrop-blur-xl sm:max-w-md"
        >
          <SheetHeader className="border-b border-border/60 px-5 py-5">
            <div className="flex items-start justify-between gap-3 pr-8">
              <div className="space-y-1">
                <SheetTitle className="text-lg font-semibold tracking-tight">
                  Reminders & updates
                </SheetTitle>
                <SheetDescription className="text-sm leading-relaxed">
                  In-app nudges for the commitments you set.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex items-center justify-between gap-2 px-5 pt-3">
            <p className="text-xs font-medium text-muted-foreground">
              {unread > 0 ? `${unread} unread` : "You're all caught up"}
            </p>
            <div className="flex items-center gap-1">
              {refreshing ? (
                <LoaderCircle className="mr-1 size-3.5 animate-spin text-muted-foreground" />
              ) : null}
              {unread > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={markAllRead}
                  className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                >
                  <CheckCheck className="size-3.5" />
                  Mark all read
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-6 pt-2">
            {!feed ? (
              <div className="space-y-3 px-2 py-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex animate-pulse items-start gap-3 rounded-2xl p-3">
                    <div className="size-9 rounded-2xl bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-1/2 rounded-full bg-muted" />
                      <div className="h-3 w-4/5 rounded-full bg-muted/80" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Bell className="size-5" />
                </span>
                <h3 className="text-base font-medium text-foreground">Nothing here yet</h3>
                <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  Task and habit reminders, milestone wins, and weekly review nudges will collect here.
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {notifications.map((notification) => {
                  const meta = TYPE_META[notification.type] ?? TYPE_META.system;
                  const Icon = meta.icon;
                  const isUnread = !notification.read_at;
                  return (
                    <li
                      key={notification.id}
                      className={cn(
                        "group relative flex items-start gap-3 rounded-2xl p-3 transition-colors",
                        isUnread ? "bg-primary/[0.04]" : "hover:bg-muted/50",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl",
                          meta.className,
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <button
                        type="button"
                        onClick={() => markRead(notification)}
                        className="min-w-0 flex-1 rounded-xl pr-7 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              "truncate text-sm",
                              isUnread
                                ? "font-semibold text-foreground"
                                : "font-medium text-foreground/80",
                            )}
                          >
                            {notification.title}
                          </span>
                          {isUnread ? (
                            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                          ) : null}
                        </span>
                        <span className="mt-0.5 line-clamp-3 block text-sm leading-relaxed text-muted-foreground">
                          {notification.message}
                        </span>
                        <span className="mt-1.5 block text-xs text-muted-foreground/80">
                          {timeAgo(notification.created_at)}
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Dismiss notification"
                        onClick={() => dismiss(notification)}
                        className="absolute top-2.5 right-2 text-muted-foreground/70 opacity-70 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
