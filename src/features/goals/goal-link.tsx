"use client";

import Link from "next/link";
import { useState } from "react";

type GoalLinkProps = {
  id: string;
  /** Loads the goal as soon as the link is on screen. Leave it out for long lists. */
  eager?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** Opens a goal without a wait: its page loads ahead, at the latest when someone reaches for the link. */
export function GoalLink({ id, eager = false, className, children }: GoalLinkProps) {
  const [isReached, setIsReached] = useState(false);
  const reach = () => setIsReached(true);
  return (
    <Link href={`/goals/${id}`} prefetch={eager || isReached ? true : "auto"} onPointerEnter={reach} onTouchStart={reach} onFocus={reach} className={className}>
      {children}
    </Link>
  );
}
