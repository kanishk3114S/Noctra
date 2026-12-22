export type Stat = {
  label: string;
  /** Null renders a dash: no data is not the same as zero. */
  value: string | null;
  /** What the number is measured over. */
  basis: string;
};

export function StatStrip({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <section aria-label={label} className="overflow-hidden rounded-lg border">
      <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col bg-surface p-4 sm:px-6 sm:py-5">
            <dt className="type-label text-muted-foreground">{stat.label}</dt>
            <dd className="type-metric mt-2">
              {stat.value ?? (
                <>
                  <span aria-hidden className="text-muted-foreground">
                    –
                  </span>
                  <span className="sr-only">No data yet</span>
                </>
              )}
            </dd>
            <dd className="type-label mt-1 text-muted-foreground">{stat.basis}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
