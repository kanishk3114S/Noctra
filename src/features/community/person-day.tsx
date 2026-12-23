"use client";

import { MessageSquare } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Person, PersonSession } from "@/db/types";
import { BlockMark, DayTimeline, DayTotal, GapRow } from "@/features/sleep/day-timeline";
import { type SleepBlock, toPersonBlocks } from "@/features/sleep/day-track";
import { formatDuration } from "@/features/sleep/night";
import { QUALITY_LABELS } from "@/features/sleep/quality";
import { plural } from "@/features/sleep/year-stats";
import { formatClock, parseTimeOfDay } from "@/lib/dates/minutes";

import { CommentThread } from "./comment-thread";

const clockOf = (moment: string) => formatClock(parseTimeOfDay(moment.slice(11)) ?? 0);

/** One day of someone's sleep: the track with its gaps, then each sleep with its note and comments. */
export function PersonDay({ person, sessions }: { person: Person; sessions: readonly PersonSession[] }) {
  const [active, setActive] = useState<string | null>(null);
  const blocks = useMemo(() => toPersonBlocks(sessions), [sessions]);
  return (
    <div>
      <DayTotal blocks={blocks} target={person.target_minutes} active={active} />
      <div className="mt-3">
        <DayTimeline blocks={blocks} active={active} onActive={setActive} />
      </div>
      <ul className="mt-4">
        {blocks.map((block) => {
          const session = sessions.find(({ id }) => id === block.id);
          if (!session) return null;
          return [
            block.gap === null ? null : <GapRow key={`${block.id}-gap`} minutes={block.gap} />,
            <Sleep key={block.id} person={person} session={session} block={block} onActive={setActive} />,
          ];
        })}
      </ul>
    </div>
  );
}

type SleepProps = { person: Person; session: PersonSession; block: SleepBlock; onActive: (id: string | null) => void };

function Sleep({ person, session, block, onActive }: SleepProps) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const count = session.comment_count;
  return (
    <li onPointerEnter={() => onActive(block.id)} onPointerLeave={() => onActive(null)} className="py-1.5">
      <div className="flex items-center gap-3">
        <BlockMark isNap={block.isNap} />
        <p className="type-body flex min-w-0 flex-1 flex-wrap gap-x-3 tabular-nums">
          <span className="font-semibold">{formatDuration(block.minutes)}</span>
          <span className="text-muted-foreground">
            {clockOf(session.starts)} to {clockOf(session.ends)}
          </span>
          {block.isNap ? <span className="text-muted-foreground">Nap</span> : null}
          {session.quality ? <span className="text-muted-foreground">Felt {QUALITY_LABELS[session.quality - 1].toLowerCase()}</span> : null}
        </p>
        <Button variant="ghost" className="-mr-2 px-2.5" aria-expanded={isOpen} aria-controls={id} onClick={() => setIsOpen(!isOpen)}>
          <MessageSquare aria-hidden strokeWidth={1.5} />
          {count > 0 ? plural(count, "comment") : person.can_comment ? "Comment" : "Comments"}
        </Button>
      </div>
      {session.note ? <p className="type-body mt-1 ml-6 max-w-prose text-pretty wrap-anywhere whitespace-pre-line">{session.note}</p> : null}
      <div id={id} className={isOpen ? "my-3 ml-1 border-l border-input pl-5" : "hidden"}>
        {isOpen ? <CommentThread username={person.username} sessionId={session.id} canComment={person.can_comment} isYou={person.is_you} /> : null}
      </div>
    </li>
  );
}
