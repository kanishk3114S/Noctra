import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ChangeButton } from "@/components/shared/change-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import type { HiddenPerson, Report } from "@/db/types";
import { loadReviewDesk } from "@/features/community/moderation";
import { REASON_LABELS } from "@/features/community/safety";
import { attempt } from "@/lib/attempt";
import { formatIsoDate } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <Suspense fallback={<RegionLoading label="this page" className="h-96" />}>
      <Desk />
    </Suspense>
  );
}

async function loadDesk() {
  "use cache: private";
  cacheLife("personal");
  return { desk: await loadReviewDesk() };
}

/** For moderators. To everyone else the page doesn't exist. */
async function Desk() {
  const loaded = await attempt(loadDesk);
  if (!loaded) return <RegionError title="The reports couldn't load" />;
  if (!loaded.desk) return <EmptyState headingLevel="h1" title="This page isn't here" description="The address may be wrong." />;
  const { reports, hidden } = loaded.desk;
  return (
    <>
      <PageHeader title="Reports" description="Oldest first. Only moderators see this page." />
      <div className="stagger flex max-w-3xl flex-col gap-8">
        <Panel aria-labelledby="open-title">
          <PanelHeader>
            <PanelTitle id="open-title">Open reports</PanelTitle>
          </PanelHeader>
          {reports.length > 0 ? (
            <ul>
              {reports.map((report) => (
                <OpenReport key={report.id} report={report} />
              ))}
            </ul>
          ) : (
            <p className="type-body border-t pt-4 text-muted-foreground">Nothing to review.</p>
          )}
        </Panel>
        {hidden.length > 0 ? <HiddenProfiles people={hidden} /> : null}
      </div>
    </>
  );
}

/** The day in UTC is close enough here. */
const day = (moment: string) => formatIsoDate(moment.slice(0, 10), { month: "short", day: "numeric", year: "numeric" });

function OpenReport({ report }: { report: Report }) {
  const url = `/api/reports/${report.id}`;
  return (
    <li className="border-t py-5">
      <h3 className="type-heading wrap-anywhere">{REASON_LABELS[report.reason]}</h3>
      <p className="type-body mt-1 wrap-anywhere text-muted-foreground">
        {report.subject === "comment" ? "Comment by " : "Profile of "}
        {report.person_username && !report.person_hidden ? (
          <Link href={`/people/${report.person_username}`} className="text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground">
            {report.person_name}
          </Link>
        ) : (
          <span className="text-foreground">{report.person_name}</span>
        )}
        , reported by {report.reporter_name} on {day(report.created_at)}
      </p>
      <blockquote className="type-body mt-3 max-w-prose border-l border-input pl-4 text-pretty wrap-anywhere whitespace-pre-line">{report.evidence}</blockquote>
      {report.details ? (
        <p className="type-body mt-3 max-w-prose text-pretty wrap-anywhere whitespace-pre-line">
          <span className="text-muted-foreground">{report.reporter_name} added: </span>
          {report.details}
        </p>
      ) : null}
      {report.subject === "comment" && !report.comment_exists ? <p className="type-label mt-3 text-muted-foreground">The comment is already deleted.</p> : null}
      {report.person_hidden ? <p className="type-label mt-3 text-muted-foreground">Their profile is already hidden.</p> : null}
      <div className="mt-4 flex flex-wrap gap-3">
        {report.comment_exists ? <ChangeButton method="PATCH" url={url} body={{ decision: "remove" }} label="Delete comment" pendingLabel="Deleting" variant="destructiveSubtle" confirm="Delete it for good?" /> : null}
        {report.person_hidden ? null : <ChangeButton method="PATCH" url={url} body={{ decision: "hide" }} label="Hide profile" pendingLabel="Hiding" variant="destructiveSubtle" />}
        <ChangeButton method="PATCH" url={url} body={{ decision: "dismiss" }} label="Dismiss" pendingLabel="Dismissing" />
      </div>
    </li>
  );
}

function HiddenProfiles({ people }: { people: readonly HiddenPerson[] }) {
  return (
    <Panel aria-labelledby="hidden-title">
      <PanelHeader>
        <PanelTitle id="hidden-title">Hidden profiles</PanelTitle>
        <p className="type-label text-muted-foreground">Out of sight, and can&apos;t comment on others</p>
      </PanelHeader>
      <ul>
        {people.map(({ id, name, created_at }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3">
            <p className="type-body min-w-0 wrap-anywhere">
              <span className="font-semibold">{name}</span> <span className="text-muted-foreground">since {day(created_at)}</span>
            </p>
            <ChangeButton method="DELETE" url={`/api/hidden-profiles/${id}`} label="Show again" pendingLabel="Showing" />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
