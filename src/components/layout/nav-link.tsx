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

/** A link that marks itself with aria-current on its own route and below it. */
export function NavLink(props: NavLinkProps) {
  // Pages with an ID in their address don't know it while prerendering, so the
  // plain link stands in until they do.
  return (
    <Suspense fallback={<Link {...props} />}>
      <CurrentLink {...props} />
    </Suspense>
  );
}

function CurrentLink(props: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === props.href || pathname.startsWith(`${props.href}/`);
  return <Link {...props} aria-current={isActive ? "page" : undefined} />;
}
