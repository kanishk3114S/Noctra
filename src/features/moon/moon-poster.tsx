import { blankShade, brightness, dot, LIGHT, nightSpiral, openingView, rotate, TILE_HALF, tileAxes, type Vector, VIEW_EXTENT } from "./night-spiral";

/** A tile's own colour, mixed with the shade as the light leaves it. The shader in moon-scene.ts does the same. */
function fillOf(level: number, index: number, isToday: boolean, light: number) {
  const token = level > 0 ? `--heat-${level}` : isToday ? "--waking" : `--moon-blank-${blankShade(index)}`;
  return `color-mix(in srgb, var(${token}) ${Math.round(light * 100)}%, var(--moon-shadow))`;
}

/**
 * The moon as a still drawing. It paints before any script runs, and it stays
 * when the browser has no WebGL or no JavaScript.
 */
export function MoonPoster({ levels, todayIndex, className }: { levels: readonly number[]; todayIndex?: number; className?: string }) {
  const nights = nightSpiral(levels.length);
  const view = openingView(todayIndex === undefined ? undefined : nights[todayIndex]);
  const tiles = nights.flatMap((night, index) => {
    const facing = rotate(night, view);
    if (facing[2] < 0.04) return [];

    const { east, north } = tileAxes(night);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([along, up]) => {
      const corner = night.map((value, axis) => value + TILE_HALF * (along * east[axis] + up * north[axis]));
      const [x, y] = rotate([corner[0], corner[1], corner[2]] satisfies Vector, view);
      return `${x.toFixed(3)} ${(-y).toFixed(3)}`;
    });
    return [<path key={index} d={`M${corners.join("L")}Z`} style={{ fill: fillOf(levels[index], index, index === todayIndex, brightness(dot(facing, LIGHT))) }} />];
  });

  return (
    <svg viewBox={`${-VIEW_EXTENT} ${-VIEW_EXTENT} ${VIEW_EXTENT * 2} ${VIEW_EXTENT * 2}`} aria-hidden className={className}>
      <circle r="1" style={{ fill: "var(--moon-ground)" }} />
      {tiles}
    </svg>
  );
}
