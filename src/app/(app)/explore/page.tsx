import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { buttonVariants } from "@/components/ui/button";
import { exploreHref, readExplore } from "@/features/community/explore-url";
import { explorePeople } from "@/features/community/people";
import { PeopleSearch } from "@/features/community/people-search";
import { PersonCard } from "@/features/community/person-card";
import { attempt } from "@/lib/attempt";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage({ searchParams }: PageProps<"/explore">) {
  return (
    <>
      <PageHeader title="Explore" description="People who made their sleep public" />
      <Suspense fallback={<RegionLoading label="people" className="h-96" />}>
        <Explore searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Explore({ searchParams }: Pick<PageProps<"/explore">, "searchParams">) {
  const { search, page } = readExplore(await searchParams);
  return (
    <>
      <PeopleSearch initial={search} />
      <Suspense key={`${search} ${page}`} fallback={<RegionLoading label="people" className="h-96" />}>
        <People search={search} page={page} />
      </Suspense>
    </>
  );
}

async function loadPeople(search: string, page: number) {
  "use cache: private";
  cacheLife("personal");
  return explorePeople(search, page);
}

async function People({ search, page }: { search: string; page: number }) {
  const loaded = await attempt(() => loadPeople(search, page));
  if (!loaded) return <RegionError title="People couldn't load" />;
  const { people, hasMore } = loaded;
  if (people.length === 0) return <Nobody search={search} page={page} />;
  return (
    <>
      <ul className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
        {people.map((person) => (
          <PersonCard key={person.username} person={person} />
        ))}
      </ul>
      {page > 1 || hasMore ? (
        <nav aria-label="Explore pages" className="mt-8 flex flex-wrap gap-3">
          {page > 1 ? (
            <Link href={exploreHref(search, page - 1)} prefetch className={buttonVariants({ variant: "secondary" })}>
              Previous people
            </Link>
          ) : null}
          {hasMore ? (
            <Link href={exploreHref(search, page + 1)} prefetch className={buttonVariants({ variant: "secondary" })}>
              More people
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}

function Nobody({ search, page }: { search: string; page: number }) {
  if (search || page > 1) {
    return (
      <Panel>
        <EmptyState title={search ? `Nobody found for “${search}”` : "That's everyone"} description={search ? "Only public profiles show up here. Check the spelling, or try part of the name." : "There are no more public profiles."}>
          <Link href="/explore" className={buttonVariants({ variant: "secondary" })}>
            See everyone
          </Link>
        </EmptyState>
      </Panel>
    );
  }
  return (
    <Panel>
      <EmptyState title="Nobody is public yet" description="Profiles are private until someone chooses otherwise. Make yours public to be the first here and let others leave you advice.">
        <Link href="/settings" className={buttonVariants()}>
          Open profile settings
        </Link>
      </EmptyState>
    </Panel>
  );
}
