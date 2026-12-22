"use client";

import { PanelLeft } from "lucide-react";
import { useSyncExternalStore } from "react";

import { isSidebarCollapsed, subscribeToSidebar, toggleSidebar } from "./sidebar-state";

export function SidebarToggle({ className }: { className?: string }) {
  const collapsed = useSyncExternalStore(subscribeToSidebar, isSidebarCollapsed, () => false);
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <button type="button" onClick={toggleSidebar} aria-expanded={!collapsed} aria-controls="app-sidebar" aria-label={label} title={label} className={className}>
      <PanelLeft aria-hidden className="size-4.5 shrink-0" strokeWidth={1.5} />
      <span aria-hidden className="sidebar-collapsed:hidden">
        Collapse
      </span>
    </button>
  );
}
