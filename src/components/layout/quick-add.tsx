"use client";

import Link from "next/link";
import { ListTodo, Plus, Repeat, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/tasks?new=1", label: "New task", hint: "Something to do", icon: ListTodo },
  { href: "/goals/new", label: "New goal", hint: "A bigger outcome", icon: Target },
  { href: "/habits?new=1", label: "New habit", hint: "A routine to build", icon: Repeat },
];

/** The centre "+" action: a small menu for adding a task, goal, or habit. */
export function QuickAdd({
  className,
  align = "end",
  side = "bottom",
}: {
  className?: string;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="icon"
          aria-label="Quick add"
          className={cn(
            "size-11 rounded-full shadow-[0_12px_30px_-10px_color-mix(in_oklab,var(--primary)_75%,transparent)]",
            className,
          )}
        >
          <Plus className="size-5" strokeWidth={2.4} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side={side}
        sideOffset={12}
        className="w-56 rounded-2xl p-1.5"
      >
        <DropdownMenuLabel>Add something</DropdownMenuLabel>
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <DropdownMenuItem key={item.href} asChild className="rounded-xl px-2 py-2">
              <Link href={item.href}>
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className="text-xs text-muted-foreground">{item.hint}</span>
                </span>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
