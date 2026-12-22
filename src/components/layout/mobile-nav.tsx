import { NavLink } from "./nav-link";
import { NAVIGATION_ITEMS } from "./navigation";

export function MobileNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t bg-background-secondary pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {NAVIGATION_ITEMS.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              className="flex h-14 flex-col items-center justify-center gap-1 text-xs text-muted-foreground transition-colors -outline-offset-2 aria-[current=page]:text-primary"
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
