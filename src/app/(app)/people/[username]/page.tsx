import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { StatStrip } from "@/components/shared/stat-strip";
import { buttonVariants } from "@/components/ui/button";
import type { Person, PersonSession } from "@/db/types";
import { CommentThread } from "@/features/community/comment-thread";
import { getPerson, listPersonDays, listPersonGoals, listPersonSessions } from "@/features/community/people";
import { PersonCalendar } from "@/features/community/person-calendar";
import { PersonDay } from "@/features/community/person-day";
import { PersonGoals } from "@/features/community/person-goals";
import { SafetyActions } from "@/features/community/safety-actions";
import { isUsername } from "@/features/profile/about";
import { Avatar } from "@/features/profile/avatar";
import { groupByDay } from "@/features/sleep/day-track";
import { yearWithEdges } from "@/features/sleep/days";
import { describeAgainstTarget, formatDuration } from "@/features/sleep/night";
import { SleepMoon } from "@/features/sleep/sleep-moon";
import { yearStats } from "@/features/sleep/year-stats";
import { attempt } from "@/lib/attempt";
import { addDays, formatIsoDate, isCalendarDate } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Profile" };

const DAYS_PER_PAGE = 5;
/** Stands in for "no end". */
const LAST_DATE = "9999-12-31";

type Props = PageProps<"/people/[username]">;

export default function PersonPage(props: Props) {
  return (
    <Suspense fallback={<RegionLoading label="this profile" className="h-[36rem]" />}>
      <Profile {...props} />
    </Suspense>
  );
}

async function loadPerson(username: string, before: string) {
  "use cache: private";
  cacheLife("personal");
  const person = isUsername(username) ? await getPerson(username) : null;
  if (!person) return null;
  // Yesterday in UTC is never later than the visitor's own date, wherever they are.
  const firstYear = addDays(new Date().toISOString().slice(0, 10), -1).slice(0, 4);
  const [days, sessions, goals] = await Promise.all([
    listPersonDays(username, yearWithEdges(firstYear).start, LAST_DATE),
    // One more day than shown says whether there are older ones.
    listPersonSessions(username, before, DAYS_PER_PAGE + 1),
    person.shares_goals ? listPersonGoals(username) : [],
  ]);
  return { person, days, sessions, goals, firstYear: Number(firstYear) };
}

async function Profile({ params, searchParams }: Props) {
  const [{ username }, { before }] = await Promise.all([params, searchParams]);
  const from = typeof before === "string" && isCalendarDate(before) ? before : LAST_DATE;
  const loaded = await attempt(async () => ({ found: await loadPerson(username.toLowerCase(), from) }));
  if (!loaded) return <RegionError title="This profile couldn't load" />;
  if (!loaded.found) {
    return (
      <EmptyState headingLevel="h1" title="This profile isn't here" description="It may be private, or the address is wrong.">
        <Link href="/explore" className={buttonVariants()}>
          Explore people
        </Link>
      </EmptyState>
    );
  }

  const { person, days, sessions, goals, firstYear } = loaded.found;
  return (
    <div className="stagger flex flex-col gap-8">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:pb-10">
        <SleepMoon days={days} target={person.target_minutes} subject={`${person.display_name}'s sleep`} />
        <About person={person} />
      </div>
      <StatStrip label="Sleep statistics" stats={yearStats(firstYear, days, person.target_minutes)} />
      <Nights person={person} sessions={sessions} isFirstPage={from === LAST_DATE} />
      <Panel aria-labelledby="calendar-title">
        <PanelHeader>
          <PanelTitle id="calendar-title">Sleep calendar</PanelTitle>
          <p className="type-label text-muted-foreground">Against a target of {formatDuration(person.target_minutes)} a day</p>
        </PanelHeader>
        <PersonCalendar person={person} days={days} firstYear={firstYear} />
      </Panel>
      {goals.length > 0 ? (
        <Panel aria-labelledby="goals-title">
          <PanelHeader>
            <PanelTitle id="goals-title">Goals</PanelTitle>
          </PanelHeader>
          <PersonGoals goals={goals} />
        </Panel>
      ) : null}
      <Panel aria-labelledby="advice-title">
        <PanelHeader>
          <PanelTitle id="advice-title">Comments</PanelTitle>
          <p className="type-label text-muted-foreground">About their sleep as a whole</p>
        </PanelHeader>
        <CommentThread username={person.username} sessionId={null} canComment={person.can_comment} isYou={person.is_you} />
      </Panel>
    </div>
  );
}

function About({ person }: { person: Person }) {
  return (
    <header className="max-lg:order-first">
      <div className="flex items-center gap-5">
        <Avatar id={person.avatar_id} name={person.display_name} className="size-20 text-3xl sm:size-24" />
        <div className="min-w-0">
          <h1 className="type-title wrap-anywhere">{person.display_name}</h1>
          <p className="type-body text-muted-foreground">@{person.username}</p>
        </div>
      </div>
      {person.bio ? <p className="type-lead mt-5 max-w-prose wrap-anywhere whitespace-pre-line">{person.bio}</p> : null}
      {person.is_you ? (
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t pt-5">
          <p className="type-body max-w-sm text-pretty text-muted-foreground">{describeOwnProfile(person)}</p>
          <Link href="/settings" prefetch className={buttonVariants({ variant: "secondary" })}>
            Edit profile
          </Link>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3 border-t pt-5">
          <SafetyActions target={{ username: person.username, commentId: null }} name={person.display_name} look="button" />
        </div>
      )}
    </header>
  );
}

/** The page shows the owner everything, so it says what others don't get. */
function describeOwnProfile({ is_public, is_hidden, shares_notes, shares_goals }: Person): string {
  if (is_hidden) return "A moderator hid this profile after a report. Only you can open it, and you can't comment on others for now.";
  if (!is_public) return "This is your own profile. It is private, so nobody else can open it.";
  return shares_notes && shares_goals ? "This is your own profile. Anyone signed in can see it." : "This is your own profile. Others don't see what you chose not to share.";
}

function Nights({ person, sessions, isFirstPage }: { person: Person; sessions: readonly PersonSession[]; isFirstPage: boolean }) {
  const found = groupByDay(sessions);
  const days = found.slice(0, DAYS_PER_PAGE);
  const last = days.at(-1);
  const hasMore = found.length > DAYS_PER_PAGE;
  const profile = `/people/${person.username}`;
  return (
    <Panel aria-labelledby="nights-title">
      <PanelHeader>
        <PanelTitle id="nights-title">{isFirstPage ? "Latest days" : "Earlier days"}</PanelTitle>
        <p className="type-label text-muted-foreground">Every sleep, and the gaps between</p>
      </PanelHeader>
      {days.length > 0 ? (
        <ul>
          {days.map(({ date, sessions: ofDay }) => {
            const minutes = ofDay.reduce((sum, session) => sum + session.minutes, 0);
            return (
              <li key={date} className="grid grid-cols-1 gap-x-10 gap-y-4 border-t py-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
                <div>
                  <h3 className="type-heading">
                    <time dateTime={date}>{formatIsoDate(date, { weekday: "long", month: "long", day: "numeric" })}</time>
                  </h3>
                  <p className="type-metric mt-2">{formatDuration(minutes)}</p>
                  <p className="type-label mt-1 text-muted-foreground">{describeAgainstTarget(minutes, person.target_minutes)}</p>
                </div>
                <PersonDay person={person} sessions={ofDay} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="type-body border-t py-4 text-muted-foreground">{isFirstPage ? "No sleep recorded yet." : "Nothing older than this."}</p>
      )}
      {!isFirstPage || hasMore ? (
        <nav aria-label="Pages of days" className="flex flex-wrap gap-3 border-t pt-5">
          {isFirstPage ? null : (
            <Link href={profile} prefetch scroll={false} className={buttonVariants({ variant: "secondary" })}>
              Back to latest
            </Link>
          )}
          {hasMore && last ? (
            <Link href={{ pathname: profile, query: { before: last.date } }} prefetch scroll={false} className={buttonVariants({ variant: "secondary" })}>
              Earlier days
            </Link>
          ) : null}
        </nav>
      ) : null}
    </Panel>
  );
}
