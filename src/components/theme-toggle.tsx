"use client";

import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

import { useTheme, type Theme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Theme; label: string; hint: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", hint: "Soft lavender", icon: Sun },
  { value: "dark", label: "Dark", hint: "Deep plum", icon: Moon },
  { value: "system", label: "System", hint: "Match device", icon: Monitor },
];

/** Light by default; dark is opt-in or follows the device when "System" is chosen. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative rounded-full text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          aria-label="Change color theme"
        >
          <Sun className="size-[18px] rotate-0 scale-100 transition-all duration-200 dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute size-[18px] rotate-90 scale-0 transition-all duration-200 dark:rotate-0 dark:scale-100" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-48 rounded-2xl p-1.5">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const active = theme === option.value;
          return (
            <DropdownMenuItem
              key={option.value}
              onSelect={() => setTheme(option.value)}
              className={cn(
                "rounded-xl px-2 py-2",
                active && "bg-primary/8 text-foreground focus:bg-primary/10",
              )}
            >
              <Icon className="text-muted-foreground" />
              <span className="flex flex-1 flex-col">
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">{option.hint}</span>
              </span>
              {active ? <Check className="size-4 text-primary" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
