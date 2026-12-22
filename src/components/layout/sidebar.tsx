import Link from "next/link";

import { LogoMark } from "./logo";
import { NavLink } from "./nav-link";
import { NAVIGATION_ITEMS } from "./navigation";
import { SidebarToggle } from "./sidebar-toggle";

const rowClass =
  "type-body flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground";

export function Sidebar() {
  return (
    <aside
      id="app-sidebar"
      className="sticky top-0 hidden h-dvh w-(--sidebar-width) shrink-0 flex-col border-r bg-background-secondary px-3 py-4 md:flex"
    >
      <Link href="/dashboard" aria-label="NOCTRA, go to Overview" className="flex h-9 items-center gap-2.5 rounded-md px-3">
        <LogoMark className="size-5 shrink-0" />
        <span className="font-medium sidebar-collapsed:hidden">NOCTRA</span>
      </Link>

      <nav aria-label="Main" className="mt-6">
        <ul className="flex flex-col gap-1">
          {NAVIGATION_ITEMS.map(({ label, href, icon: Icon }) => (
            <li key={href}>
              <NavLink href={href} title={label} className={`${rowClass} aria-[current=page]:bg-surface-raised aria-[current=page]:text-foreground`}>
                <Icon aria-hidden className="size-4.5 shrink-0" strokeWidth={1.5} />
                <span className="sidebar-collapsed:sr-only">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <SidebarToggle className={`${rowClass} mt-auto`} />
    </aside>
  );
}
