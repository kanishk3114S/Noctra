import { ChartNoAxesColumn, Compass, LayoutDashboard, type LucideIcon, Moon, Settings2, Target } from "lucide-react";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Pages elsewhere that belong to this item too. */
  also?: string;
};

export const NAVIGATION_ITEMS: NavigationItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Sleep", href: "/sleep", icon: Moon },
  { label: "Goals", href: "/goals", icon: Target },
  { label: "Insights", href: "/insights", icon: ChartNoAxesColumn },
  { label: "Explore", href: "/explore", icon: Compass, also: "/people" },
];

/** Last in the sidebar. On phones it sits in the top bar, so the bottom bar keeps room for its labels. */
export const SETTINGS_ITEM: NavigationItem = { label: "Settings", href: "/settings", icon: Settings2, also: "/reports" };
