export type Stat = {
  label: string;
  /** Null draws the hatching: no data is not the same as zero. */
  value: string | null;
  /** What the number is measured over. */
  basis: string;
};

export function StatStrip({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <section aria-label={label} className="border-y">
      <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col bg-background px-4 py-5 sm:px-6">
            <dt className="type-body font-semibold">{stat.label}</dt>
            <dd className="type-metric mt-3">
              {stat.value ?? (
                <>
                  <span aria-hidden className="hatched block h-9 w-20 border" />
                  <span className="sr-only">No data yet</span>
                </>
              )}
            </dd>
            <dd className="type-label mt-3 text-muted-foreground">{stat.basis}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
