"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { exploreHref, SEARCH_MAX } from "./explore-url";

/** Long enough that a word is searched for once, not letter by letter. */
const PAUSE_MS = 300;

/** Searches while typing. The address keeps the search, so going back returns to it. */
export function PeopleSearch({ initial }: { initial: string }) {
  const router = useRouter();
  const timer = useRef<number | undefined>(undefined);
  const [isSearching, startSearching] = useTransition();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const search = (text: string) => startSearching(() => router.replace(exploreHref(text), { scroll: false }));

  return (
    <search className="mb-6 block">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          window.clearTimeout(timer.current);
          search(String(new FormData(event.currentTarget).get("q") ?? ""));
        }}
        className="flex max-w-lg gap-2"
      >
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" strokeWidth={1.5} />
          <Input
            type="search"
            name="q"
            aria-label="Search by name or username"
            placeholder="Name or username"
            autoComplete="off"
            maxLength={SEARCH_MAX}
            defaultValue={initial}
            onChange={(event) => {
              const text = event.target.value;
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => search(text), PAUSE_MS);
            }}
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="secondary" className="h-11">
          Search
        </Button>
      </form>
      <p role="status" className="sr-only">
        {isSearching ? "Searching" : null}
      </p>
    </search>
  );
}
