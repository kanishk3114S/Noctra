"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

type NavLinkProps = {
  href: string;
  className?: string;
  title?: string;
  children: React.ReactNode;
};

/** A menu link. It marks itself on its own route and below it, and loads its page ahead so opening it takes no wait. */
export function NavLink(props: NavLinkProps) {
  // Pages with an ID in their address don't know it while prerendering, so the
  // plain link stands in until they do.
  return (
    <Suspense fallback={<Link prefetch {...props} />}>
      <CurrentLink {...props} />
    </Suspense>
  );
}

function CurrentLink(props: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === props.href || pathname.startsWith(`${props.href}/`);
  return <Link prefetch {...props} aria-current={isActive ? "page" : undefined} />;
}
