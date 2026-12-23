export const SEARCH_MAX = 80;

/** Leaves out what is the same as the plain page. */
export function exploreHref(search: string, page = 1): string {
  const query = new URLSearchParams();
  if (search.trim()) query.set("q", search.trim());
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/explore?${query}` : "/explore";
}

/** Anything unreadable means no search, or the first page. */
export function readExplore({ q, page }: Record<string, string | string[] | undefined>): { search: string; page: number } {
  const number = Number(page);
  return { search: typeof q === "string" ? q.trim().slice(0, SEARCH_MAX) : "", page: Number.isInteger(number) && number > 1 && number <= 1000 ? number : 1 };
}
