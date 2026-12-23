"use client";

import { Moon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { Goal } from "@/db/types";

import { GoalDialog } from "./goal-dialog";
import { toGoalColor, toGoalIcon } from "./goal";
import { GOAL_ICON } from "./goal-icon";

/** Roughly what fits beside each other. The rest loads when someone reaches for it. */
const LOADED_AHEAD = 6;

const TAB =
  "type-body relative flex h-12 items-center gap-2 px-3 whitespace-nowrap text-muted-foreground transition-colors -outline-offset-2 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-nav-active-bar after:opacity-0 hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:after:opacity-100";

/** Moves between sleep and the goals, each with its own moon. */
export function SpaceSwitcher({ goals }: { goals: readonly Goal[] }) {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);

  // Brings the open space into view without moving the page itself.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (list && current) list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Sleep and goals" className="mb-6 flex border-b">
      <ul ref={listRef} className="relative -mb-px flex min-w-0 flex-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
        <li>
          <Link href="/dashboard" prefetch aria-current={pathname === "/dashboard" ? "page" : undefined} className={TAB}>
            <Moon aria-hidden className="size-4" strokeWidth={1.5} />
            Sleep
          </Link>
        </li>
        {goals.map((goal, index) => (
          <GoalTab key={goal.id} goal={goal} isCurrent={pathname === `/goals/${goal.id}`} isEager={index < LOADED_AHEAD} />
        ))}
      </ul>
      <div className="flex shrink-0 items-center border-l pl-2">
        <GoalDialog label="New goal" variant="ghost" />
      </div>
    </nav>
  );
}

function GoalTab({ goal, isCurrent, isEager }: { goal: Goal; isCurrent: boolean; isEager: boolean }) {
  const [isReached, setIsReached] = useState(false);
  const reach = () => setIsReached(true);
  const { icon: Icon } = GOAL_ICON[toGoalIcon(goal.icon)];
  return (
    <li>
      <Link
        href={`/goals/${goal.id}`}
        prefetch={isEager || isReached ? true : "auto"}
        onPointerEnter={reach}
        onTouchStart={reach}
        onFocus={reach}
        aria-current={isCurrent ? "page" : undefined}
        data-goal-color={toGoalColor(goal.color)}
        className={`${TAB} after:bg-heat-4`}
      >
        <Icon aria-hidden className="size-4 text-heat-4" strokeWidth={1.5} />
        <span className="max-w-40 truncate">{goal.name}</span>
      </Link>
    </li>
  );
}
