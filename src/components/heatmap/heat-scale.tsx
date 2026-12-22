/** Progress against a daily target, PRD 6.5. Shared by sleep and goals. */
const HEAT_SCALE = [
  { swatch: "bg-heat-5", label: "110% or more" },
  { swatch: "bg-heat-4", label: "90 to 109%" },
  { swatch: "bg-heat-3", label: "75 to 89%" },
  { swatch: "bg-heat-2", label: "50 to 74%" },
  { swatch: "bg-heat-1", label: "Below 50%" },
  { swatch: "bg-heat-0", label: "Not recorded" },
];

export function HeatScale({ title }: { title: string }) {
  return (
    <div>
      <h3 className="type-label text-muted-foreground">{title}</h3>
      <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3 wide:grid-cols-1">
        {HEAT_SCALE.map(({ swatch, label }) => (
          <li key={label} className="type-label flex items-center gap-2">
            <span aria-hidden className={`size-3 shrink-0 rounded-[3px] ${swatch}`} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
