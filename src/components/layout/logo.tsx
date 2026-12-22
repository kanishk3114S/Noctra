/** Nine nights, five of them lit: a crescent on the heatmap grid. */
const TILES = [
  { x: 1, y: 1, lit: false },
  { x: 9, y: 1, lit: true },
  { x: 17, y: 1, lit: false },
  { x: 1, y: 9, lit: true },
  { x: 9, y: 9, lit: false },
  { x: 17, y: 9, lit: false },
  { x: 1, y: 17, lit: true },
  { x: 9, y: 17, lit: true },
  { x: 17, y: 17, lit: true },
];

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      {TILES.map(({ x, y, lit }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" className={lit ? "fill-primary" : "fill-input/45"} />
      ))}
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return <span className={`font-display text-lg font-medium tracking-tight ${className ?? ""}`}>NOCTRA</span>;
}
