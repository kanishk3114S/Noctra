import { brightness, dot, LIGHT, nightSpiral, openingView, rotate, TILE_HALF, tileAxes, type Vector, VIEW_EXTENT } from "./night-spiral";

const FILLS = ["fill-heat-0", "fill-heat-1", "fill-heat-2", "fill-heat-3", "fill-heat-4", "fill-heat-5"];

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
    return [<path key={index} d={`M${corners.join("L")}Z`} className={index === todayIndex && levels[index] === 0 ? "fill-waking" : FILLS[levels[index]]} fillOpacity={brightness(dot(facing, LIGHT)).toFixed(2)} />];
  });

  return (
    <svg viewBox={`${-VIEW_EXTENT} ${-VIEW_EXTENT} ${VIEW_EXTENT * 2} ${VIEW_EXTENT * 2}`} aria-hidden className={className}>
      <circle r="1" className="fill-background-secondary" />
      {tiles}
    </svg>
  );
}
