import "server-only";

const PAGE_SIZE = 1000;

type Page<Row> = { data: Row[] | null; error: { code: string } | null; count: number | null };

/** Reads every page of a query. It must ask for an exact count and have a fixed order. */
export async function readAll<Row>(what: string, page: (from: number, to: number) => PromiseLike<Page<Row>>): Promise<Row[]> {
  const rows: Row[] = [];
  let total: number;
  do {
    const { data, error, count } = await page(rows.length, rows.length + PAGE_SIZE - 1);
    if (error || !data) throw new Error(`Could not load ${what} (${error?.code})`);
    rows.push(...data);
    total = data.length === 0 ? 0 : (count ?? 0);
  } while (rows.length < total);
  return rows;
}
