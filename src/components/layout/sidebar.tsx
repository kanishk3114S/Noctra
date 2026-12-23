import Link from "next/link";

import { LogoMark, Wordmark } from "./logo";
import { NavLink } from "./nav-link";
import { NAVIGATION_ITEMS, SETTINGS_ITEM } from "./navigation";
import { SidebarToggle } from "./sidebar-toggle";
import { ThemeToggle } from "./theme-toggle";

const rowClass =
  "type-body flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground";

const currentClass =
  "relative before:absolute before:inset-y-2 before:left-0 before:w-0.75 before:bg-nav-active-bar before:opacity-0 aria-[current=page]:bg-nav-active aria-[current=page]:font-semibold aria-[current=page]:text-nav-active-foreground aria-[current=page]:before:opacity-100";

export function Sidebar() {
  return (
    <aside
      id="app-sidebar"
      className="sticky top-0 hidden h-dvh w-(--sidebar-width) shrink-0 flex-col border-r bg-background-secondary px-3 py-4 md:flex"
    >
      <Link href="/dashboard" aria-label="NOCTRA, go to Overview" className="flex h-9 items-center gap-2.5 rounded-md px-3">
        <LogoMark className="size-5 shrink-0" />
        <Wordmark className="sidebar-collapsed:hidden" />
      </Link>

      <nav aria-label="Main" className="mt-6">
        <ul className="flex flex-col gap-1">
          {[...NAVIGATION_ITEMS, SETTINGS_ITEM].map(({ label, href, also, icon: Icon }) => (
            <li key={href}>
              <NavLink href={href} also={also} title={label} className={`${rowClass} ${currentClass}`}>
                <Icon aria-hidden className="size-4.5 shrink-0" strokeWidth={1.5} />
                <span className="sidebar-collapsed:sr-only">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <ThemeToggle className="mt-auto mb-2 sidebar-collapsed:grid-cols-1" />
      <SidebarToggle className={rowClass} />
    </aside>
  );
}
