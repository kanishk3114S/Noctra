"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { formatDuration } from "@/features/sleep/night";
import { formatIsoDate } from "@/lib/dates/local-date";
import { cn } from "@/lib/utils";

import type { YearDay } from "./fill-year";
import type { MoonScene } from "./moon-scene";
import { nightSpiral, openingView, pickNight, VIEW_EXTENT } from "./night-spiral";

const DAYS_PER_KEY: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 };
const DRAG_THRESHOLD = 4;

type MoonProps = {
  /** Every night of one year, January first. */
  nights: readonly YearDay[];
  label: string;
  /** Shown until a night is picked. */
  hint: string;
  /** Puts a value into words. Sleep, unless it says otherwise. */
  format?: (value: number) => string;
  todayIndex?: number;
  /** Turns slowly on its own, with a button to stop it. */
  spin?: boolean;
  /** The still drawing, rendered on the server where possible. */
  poster: React.ReactNode;
  className?: string;
  globeClassName?: string;
  captionClassName?: string;
};

function describe({ date, value }: YearDay, format: (value: number) => string) {
  const day = formatIsoDate(date, { month: "long", day: "numeric" });
  return { day, amount: value === null ? "Not recorded" : format(value) };
}

export function Moon({ nights, label, hint, format = formatDuration, todayIndex, spin = false, poster, className, globeClassName, captionClassName }: MoonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MoonScene | null>(null);
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const points = useMemo(() => nightSpiral(nights.length), [nights.length]);
  const start = useMemo(() => openingView(todayIndex === undefined ? undefined : points[todayIndex]), [points, todayIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("./moon-scene")
      .then(({ createMoonScene }) => {
        if (cancelled) return;
        sceneRef.current = createMoonScene(canvas, {
          nights: points,
          levels: nights.map(({ level }) => level),
          todayIndex,
          view: start,
          spinning: spin && !reducedMotion,
          reducedMotion,
          onReady: () => setDrawn(true),
          onLost: () => setDrawn(false),
        });
      })
      .catch((error: unknown) => {
        // The still drawing stays up, and nights can still be read from it.
        console.warn("The moon is shown as a still image.", error);
      });

    // WebGL can't follow CSS variables, so a new theme has to be passed on.
    const theme = new MutationObserver(() => sceneRef.current?.refreshColors());
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

    return () => {
      cancelled = true;
      theme.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [nights, points, spin, start, todayIndex]);

  function select(index: number | null) {
    setSelected(index);
    sceneRef.current?.focus(index);
  }

  function nightAt(event: React.PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 2 - 1;
    const y = 1 - ((event.clientY - box.top) / box.height) * 2;
    return pickNight(points, x * VIEW_EXTENT, y * VIEW_EXTENT, sceneRef.current?.getView() ?? start);
  }

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag) {
      if (event.pointerType === "mouse") select(nightAt(event));
      return;
    }
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      select(null);
    }
    const radius = event.currentTarget.clientWidth / 2;
    sceneRef.current?.drag(dx / radius, dy / radius);
    drag.x = event.clientX;
    drag.y = event.clientY;
  }

  function onPointerEnd(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.moved) sceneRef.current?.release();
    else if (drag && event.type === "pointerup") select(nightAt(event));
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const current = selected ?? todayIndex ?? 0;
    const last = nights.length - 1;
    let next: number;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key in DAYS_PER_KEY) next = Math.max(0, Math.min(last, current + DAYS_PER_KEY[event.key]));
    else return;
    event.preventDefault();
    select(next);
    sceneRef.current?.turnTo(next);
  }

  function togglePaused() {
    setPaused(!paused);
    sceneRef.current?.setSpinning(paused);
  }

  const shown = describe(nights[selected ?? todayIndex ?? 0], format);

  return (
    <div className={className}>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={nights.length}
        aria-valuenow={(selected ?? todayIndex ?? 0) + 1}
        aria-valuetext={`${shown.day}, ${shown.amount}`}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          dragRef.current = { x: event.clientX, y: event.clientY, moved: false };
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && !dragRef.current?.moved) {
            dragRef.current = null;
            select(null);
          }
        }}
        className={cn("relative aspect-square cursor-grab touch-pan-y rounded-full select-none active:cursor-grabbing", globeClassName)}
      >
        <div className={cn("absolute inset-0 *:size-full", drawn && "[&_path]:hidden")}>{poster}</div>
        <canvas ref={canvasRef} aria-hidden className={cn("absolute inset-0 size-full", !drawn && "invisible")} />
      </div>
      <div className={cn("flex min-h-11 items-center gap-3", captionClassName)}>
        {spin ? (
          <button
            type="button"
            onClick={togglePaused}
            aria-label={paused ? "Turn the moon" : "Stop the moon turning"}
            className="grid size-11 shrink-0 place-items-center rounded-md border border-input transition-colors hover:bg-surface motion-reduce:hidden"
          >
            {paused ? <Play aria-hidden className="size-4" strokeWidth={1.5} /> : <Pause aria-hidden className="size-4" strokeWidth={1.5} />}
          </button>
        ) : null}
        <p className="type-body tabular-nums">
          {selected === null ? (
            <span className="text-muted-foreground">{hint}</span>
          ) : (
            <>
              <span className="font-semibold">{shown.amount}</span> <span className="text-muted-foreground">{shown.day}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
