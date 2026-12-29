import {
  LayoutDashboard,
  ListTodo,
  NotebookPen,
  Repeat,
  Settings,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  description: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Today",
    description: "Your daily focus",
    icon: LayoutDashboard,
  },
  { href: "/goals", label: "Goals", description: "What you're working toward", icon: Target },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks", description: "Everything on your list", icon: ListTodo },
  { href: "/habits", label: "Habits", shortLabel: "Habits", description: "Routines and streaks", icon: Repeat },
  { href: "/progress", label: "Progress", description: "Trends and consistency", icon: TrendingUp },
  { href: "/reviews", label: "Reviews", description: "Weekly reflections", icon: NotebookPen },
  {
    href: "/settings",
    label: "Settings",
    description: "Profile and preferences",
    icon: Settings,
  },
];

export const MOBILE_LEFT_NAV = ["/dashboard", "/goals"];
export const MOBILE_RIGHT_NAV = ["/tasks", "/habits"];

export function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findNavItem(href: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.href === href);
}
