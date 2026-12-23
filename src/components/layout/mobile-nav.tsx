import { NavLink } from "./nav-link";
import { NAVIGATION_ITEMS } from "./navigation";

export function MobileNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t bg-background-secondary pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {NAVIGATION_ITEMS.map(({ label, href, also, icon: Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              also={also}
              className="relative flex h-14 flex-col items-center justify-center gap-1 text-xs text-muted-foreground transition-colors -outline-offset-2 before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:bg-nav-active-bar before:opacity-0 aria-[current=page]:font-semibold aria-[current=page]:text-nav-active-foreground aria-[current=page]:before:opacity-100"
            >
              <Icon aria-hidden className="size-5" strokeWidth={1.5} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
