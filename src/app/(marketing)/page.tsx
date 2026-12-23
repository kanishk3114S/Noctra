import type { Metadata } from "next";
import Link from "next/link";

import { HeatScale } from "@/components/heatmap/heat-scale";
import { YearCalendar } from "@/components/heatmap/year-calendar";
import { LogoMark, Wordmark } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { GoalSampler } from "@/features/goals/goal-sampler";
import { ExampleMoon } from "@/features/landing/example-moon";
import { buildExampleYear, EXAMPLE_YEAR } from "@/features/landing/example-year";
import { MoonPoster } from "@/features/moon/moon-poster";
import { formatDuration, toAxisSpan } from "@/features/sleep/night";
import { NightAxis } from "@/features/sleep/night-axis";
import { WeekStudio } from "@/features/sleep/week-studio/week-studio";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "NOCTRA: your year of sleep, night by night" },
};

const EXAMPLE_LEVELS = buildExampleYear(EXAMPLE_YEAR).map(({ level }) => level);

const EXAMPLE_NIGHT = { bedtime: 23 * 60 + 30, duration: 8 * 60 };

const PROMISES = [
  { title: "Private until you say so", detail: "Only you can read your nights. Make your profile public and people signed in to NOCTRA can see your sleep and leave advice." },
  { title: "Nothing listens or tracks", detail: "No watch, no microphone, no guessing. NOCTRA knows the two times you type in." },
  { title: "Missing stays missing", detail: "Skip a night and its tile stays empty. It never counts as zero, and it never drags down an average." },
];

/** The sky changes from one section to the next: dusk, midnight, morning. */
function Section({ className, children, ...props }: React.ComponentProps<"section"> & { "data-sky"?: string }) {
  return (
    <section className={cn("bg-background px-4 py-20 text-foreground sm:px-8 lg:py-32", className)} {...props}>
      <div className="mx-auto max-w-[76rem]">{children}</div>
    </section>
  );
}

function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10 grid gap-4 lg:mb-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-10">
      <h2 id={id} className="type-section">
        {title}
      </h2>
      {children ? <p className="type-lead max-w-md text-muted-foreground lg:justify-self-end">{children}</p> : null}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <a href="#main" className="type-body sr-only bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-20">
        Skip to content
      </a>

      <div data-sky="dusk" className="relative isolate h-[48rem] overflow-clip bg-background text-foreground sm:h-[58rem] lg:h-[clamp(42rem,100svh,60rem)]">
        <header className="px-4 sm:px-8">
          <div className="mx-auto flex h-18 max-w-[76rem] items-center justify-between gap-4">
            <Link href="/" aria-label="NOCTRA, home" className="flex h-11 items-center gap-2.5">
              <LogoMark className="size-6" />
              <Wordmark />
            </Link>
            <nav aria-label="Account" className="flex items-center gap-1 sm:gap-3">
              <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "px-3 hover:bg-surface")}>
                Log in
              </Link>
              <Link href="/signup" className={cn(buttonVariants({ variant: "secondary" }), "max-sm:px-3")}>
                Create account
              </Link>
            </nav>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="pointer-events-none relative z-1 px-4 pt-6 outline-none sm:px-8 lg:pt-20">
          <div className="mx-auto max-w-[76rem]">
            <h1 className="type-display max-w-[11ch]">Fill the moon, night by night.</h1>
            <p className="type-lead mt-5 max-w-sm">Log when you slept. Each night lights one tile of your year.</p>
            <div className="pointer-events-auto mt-7 flex w-fit flex-wrap gap-3">
              <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                Start your year
              </Link>
              <a href="#week" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "bg-background")}>
                Try a week
              </a>
            </div>
          </div>
        </main>

        <ExampleMoon poster={<MoonPoster levels={EXAMPLE_LEVELS} />} />
      </div>

      <Section id="week" data-sky="evening" aria-labelledby="week-title">
        <SectionHead id="week-title" title="Drag a night. Watch the whole week answer.">
          Two times make a night. Averages, target and drift all follow from there.
        </SectionHead>
        <WeekStudio />
      </Section>

      <Section data-sky="midnight" aria-labelledby="midnight-title">
        <h2 id="midnight-title" className="type-display max-w-[16ch]">
          A night belongs to the morning you wake.
        </h2>
        <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end lg:gap-16">
          <div>
            <div className="type-body mb-3 flex justify-between gap-4">
              <span className="text-bedtime">Asleep December 21, 11:30 PM</span>
              <span className="text-right text-waking">Awake December 22, 7:30 AM</span>
            </div>
            <NightAxis variant="recorded" span={toAxisSpan(EXAMPLE_NIGHT.bedtime, EXAMPLE_NIGHT.duration)} caption={formatDuration(EXAMPLE_NIGHT.duration)} />
          </div>
          <p className="type-lead text-muted-foreground">
            This one counts for <span className="text-foreground">December 22</span>. Midnight never cuts a night in two.
          </p>
        </div>
      </Section>

      <Section aria-labelledby="year-title">
        <SectionHead id="year-title" title="The same moon, laid flat.">
          Every tile is a day against your target. Hollow means you didn&apos;t record it.
        </SectionHead>
        <div className="grid grid-cols-1 gap-8 wide:grid-cols-[minmax(0,1fr)_auto]">
          <YearCalendar year={EXAMPLE_YEAR} levels={EXAMPLE_LEVELS} label="Example year of sleep, as a calendar" />
          <HeatScale title="Share of target, example year" />
        </div>
      </Section>

      <Section data-sky="evening" aria-labelledby="goals-title">
        <SectionHead id="goals-title" title="Give your habits a year too.">
          Reading, training, practice. Three ways to measure, each with its own calendar. Try them.
        </SectionHead>
        <GoalSampler />
      </Section>

      <Section data-sky="blue-hour" aria-labelledby="private-title">
        <h2 id="private-title" className="type-section">
          Your nights stay yours.
        </h2>
        <dl className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-[repeat(3,minmax(0,1fr))]">
          {PROMISES.map(({ title, detail }) => (
            <div key={title} className="border-t border-input pt-4">
              <dt className="type-heading">{title}</dt>
              <dd className="type-body mt-2 text-pretty text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <div data-sky="morning" className="bg-background text-foreground">
        <section aria-labelledby="morning-title" className="px-4 pt-24 pb-20 sm:px-8 lg:pt-40 lg:pb-32">
          <div className="mx-auto flex max-w-[76rem] flex-col items-start gap-10 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="morning-title" className="type-display">
              <span className="block">Good morning.</span> How did you sleep?
            </h2>
            <Link href="/signup" className={buttonVariants({ size: "lg" })}>
              Create your account
            </Link>
          </div>
        </section>
        <footer className="px-4 sm:px-8">
          <div className="type-body mx-auto flex max-w-[76rem] flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t py-6">
            <Wordmark />
            <p className="text-muted-foreground">A personal record, not medical advice.</p>
            <nav aria-label="Footer" className="flex gap-6">
              <Link href="/login" className="py-2 underline-offset-4 hover:underline">
                Log in
              </Link>
              <a href="#main" className="py-2 underline-offset-4 hover:underline">
                Back to dusk
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
