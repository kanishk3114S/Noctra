import { ChartNoAxesColumn, LayoutDashboard, type LucideIcon, Moon, Settings2, Target } from "lucide-react";

export type NavigationItem = { label: string; href: string; icon: LucideIcon };

export const NAVIGATION_ITEMS: NavigationItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Sleep", href: "/sleep", icon: Moon },
  { label: "Goals", href: "/goals", icon: Target },
  { label: "Insights", href: "/insights", icon: ChartNoAxesColumn },
  { label: "Settings", href: "/settings", icon: Settings2 },
];
