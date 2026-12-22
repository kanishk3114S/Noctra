export type Point = { x: number; y: number };

/** A smooth path through the points, flat at each one so it never overshoots. */
export function smoothLine(points: readonly Point[]): string {
  return points
    .map(({ x, y }, index) => {
      if (index === 0) return `M${x} ${y}`;
      const previous = points[index - 1];
      const middle = (previous.x + x) / 2;
      return `C${middle} ${previous.y} ${middle} ${y} ${x} ${y}`;
    })
    .join("");
}
