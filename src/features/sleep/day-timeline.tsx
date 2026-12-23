"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatClock, MINUTES_PER_DAY, MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { cn } from "@/lib/utils";

import { placeInWindow, type SleepBlock, trackWindow } from "./day-track";
import { formatDuration } from "./night";

/** Narrower than this per hour, a short nap could not be told from a line. Then the track slides. */
const HOUR_WIDTH = 34;
/** From here on a block or a gap has room for its own label. */
const LABEL_MINUTES = 90;
const LABEL_EVERY = 3 * MINUTES_PER_HOUR;

const hourLabel = (time: number) => formatClock((time + 2 * MINUTES_PER_DAY) % MINUTES_PER_DAY).replace(":00", "");

type DayTimelineProps = {
  /** From `toBlocks`, earliest first. */
  blocks: readonly SleepBlock[];
  /** The one pointed at, here or in the list beside it. */
  active: string | null;
  onActive: (id: string | null) => void;
};

/**
 * Every sleep of a day where the clock had it, with the gaps in between. A day
 * that needs more than the usual evening to noon gets a longer track, and one
 * that doesn't fit the screen slides sideways.
 */
export function DayTimeline({ blocks, active, onActive }: DayTimelineProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState({ before: false, after: false });
  const span = trackWindow(blocks);
  const isSplit = blocks.length > 1;
  const hours = Array.from({ length: (span.to - span.from) / MINUTES_PER_HOUR + 1 }, (_, index) => span.from + index * MINUTES_PER_HOUR);
  const width = isSplit ? ((span.to - span.from) / MINUTES_PER_HOUR) * HOUR_WIDTH : undefined;
  const first = blocks.at(0)?.id;

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const measure = () => {
      const room = scroller.scrollWidth - scroller.clientWidth;
      const next = { before: scroller.scrollLeft > 2, after: scroller.scrollLeft < room - 2 };
      setHidden((current) => (current.before === next.before && current.after === next.after ? current : next));
    };
    // Opens on the first sleep of the day, not on an empty evening.
    const block = scroller.querySelector<HTMLElement>("[data-block]");
    if (block) scroller.scrollLeft = block.offsetLeft - 16;
    const sizing = new ResizeObserver(measure);
    sizing.observe(scroller);
    scroller.addEventListener("scroll", measure, { passive: true });
    return () => {
      sizing.disconnect();
      scroller.removeEventListener("scroll", measure);
    };
  }, [first, width]);

  const slide = (direction: 1 | -1) => {
    const scroller = scrollerRef.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller?.scrollBy({ left: direction * scroller.clientWidth * 0.7, behavior: calm ? "auto" : "smooth" });
  };

  const slides = hidden.before || hidden.after;
  return (
    <div>
      <div className="relative">
        <div
          ref={scrollerRef}
          // Scrolls with the arrow keys too, once it has the focus.
          tabIndex={slides ? 0 : undefined}
          role={slides ? "group" : undefined}
          aria-label={slides ? "The day, hour by hour" : undefined}
          className="overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        >
          <div className="relative" style={{ minWidth: width }}>
            <div className="relative h-32 border-b">
              {hours.map((time) => (
                <span
                  key={time}
                  aria-hidden
                  className={cn("absolute bottom-0 w-px bg-border", time % LABEL_EVERY === 0 ? "h-full" : "h-2", time === 0 && "bg-input")}
                  style={{ left: `min(${placeInWindow(span, time, time).left}, 100% - 1px)` }}
                />
              ))}
              {blocks.map((block, index) => {
                const previous = blocks.at(index - 1);
                return (
                  <div key={block.id} className="contents">
                    {block.gap !== null && previous ? (
                      <span aria-hidden className="type-data absolute top-8 bottom-0 flex items-center gap-1.5 px-1 text-muted-foreground" style={placeInWindow(span, previous.end, block.start)}>
                        <span className="h-px min-w-0 flex-1 border-t border-dashed border-input" />
                        {block.start - previous.end >= LABEL_MINUTES ? <span className="shrink-0">{formatDuration(block.gap)}</span> : null}
                        <span className="h-px min-w-0 flex-1 border-t border-dashed border-input" />
                      </span>
                    ) : null}
                    <Block block={block} style={placeInWindow(span, block.start, block.end)} isDimmed={active !== null && active !== block.id} onActive={onActive} />
                  </div>
                );
              })}
            </div>
            <div aria-hidden className="type-data relative mt-2 h-4.5 text-muted-foreground">
              {hours
                .filter((time) => time % LABEL_EVERY === 0)
                .map((time, index, all) => (
                  <span
                    key={time}
                    className={cn("absolute whitespace-nowrap", index === 0 ? "" : index === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2", !isSplit && index % 2 === 1 && "max-sm:hidden")}
                    style={{ left: placeInWindow(span, time, time).left }}
                  >
                    {hourLabel(time)}
                  </span>
                ))}
            </div>
          </div>
        </div>
        {hidden.before ? <Fade side="left" /> : null}
        {hidden.after ? <Fade side="right" /> : null}
      </div>
      {slides ? (
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="type-label text-muted-foreground">Slide to see the whole day</p>
          <div className="flex">
            <Button variant="ghost" size="icon" aria-label="Earlier in the day" aria-disabled={!hidden.before} onClick={() => slide(-1)} className="aria-disabled:opacity-40">
              <ChevronLeft aria-hidden strokeWidth={1.5} />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Later in the day" aria-disabled={!hidden.after} onClick={() => slide(1)} className="aria-disabled:opacity-40">
              <ChevronRight aria-hidden strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const Fade = ({ side }: { side: "left" | "right" }) => (
  <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 w-8 from-surface to-transparent", side === "left" ? "left-0 bg-linear-to-r" : "right-0 bg-linear-to-l")} />
);

type BlockProps = { block: SleepBlock; style: React.CSSProperties; isDimmed: boolean; onActive: (id: string | null) => void };

function Block({ block, style, isDimmed, onActive }: BlockProps) {
  const isWide = block.end - block.start >= LABEL_MINUTES;
  const length = formatDuration(block.minutes);
  return (
    <div
      data-block
      onPointerEnter={() => onActive(block.id)}
      onPointerLeave={() => onActive(null)}
      className={cn("absolute top-8 bottom-0 transition-opacity", isDimmed && "opacity-40")}
      style={style}
    >
      <div className={cn("flex size-full origin-bottom animate-grow-up items-center justify-center overflow-hidden border-x-4 border-r-waking border-l-bedtime px-1", block.isNap ? "bg-heat-3" : "bg-heat-4")}>
        {isWide ? <span className={cn("type-body truncate font-semibold tabular-nums", block.isNap ? "text-heat-text-3" : "text-heat-text-4")}>{length}</span> : null}
      </div>
      {isWide ? null : <span className="type-data absolute bottom-full left-1/2 mb-1 -translate-x-1/2 font-semibold whitespace-nowrap">{length}</span>}
    </div>
  );
}

/** What the day adds up to against the target, one segment per sleep. */
export function DayTotal({ blocks, target, active }: { blocks: readonly SleepBlock[]; target: number; active: string | null }) {
  const total = blocks.reduce((sum, { minutes }) => sum + minutes, 0);
  const full = Math.max(total, target);
  return (
    <div aria-hidden className="relative h-3 bg-surface-raised">
      <div className="flex h-full origin-left animate-grow-across gap-0.5">
        {blocks.map(({ id, isNap, minutes }) => (
          <span key={id} className={cn("h-full transition-opacity", isNap ? "bg-heat-3" : "bg-heat-4", active !== null && active !== id && "opacity-40")} style={{ width: `${(minutes / full) * 100}%` }} />
        ))}
      </div>
      {total > target ? <span className="absolute -inset-y-1 w-0.5 bg-foreground" style={{ left: `${(target / full) * 100}%` }} /> : null}
    </div>
  );
}

/** The time between two rows of a list of sleeps. */
export function GapRow({ minutes }: { minutes: number }) {
  return (
    <li className="type-data flex items-center gap-3 py-1 text-muted-foreground">
      <span aria-hidden className="ml-1.5 h-4 border-l border-dashed border-input" />
      {formatDuration(minutes)} gap
    </li>
  );
}

/** Marks a row with the colour of its block. */
export const BlockMark = ({ isNap }: { isNap: boolean }) => <span aria-hidden className={cn("size-3 shrink-0 rounded-sm", isNap ? "bg-heat-3" : "bg-heat-4")} />;
