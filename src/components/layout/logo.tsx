/** A night on the axis: bedtime, sleep, waking. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
      <path d="M3 5v14" className="stroke-bedtime" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M9 12h6" className="stroke-primary" strokeWidth="6" strokeLinecap="round" />
      <path d="M21 5v14" className="stroke-waking" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
