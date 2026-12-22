"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLinkProps = {
  href: string;
  className?: string;
  title?: string;
  children: React.ReactNode;
};

/** A link that marks itself with aria-current on its own route and below it. */
export function NavLink({ href, className, title, children }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link href={href} className={className} title={title} aria-current={isActive ? "page" : undefined}>
      {children}
    </Link>
  );
}
