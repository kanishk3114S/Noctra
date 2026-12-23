/**
 * The geometry of the moon: one point per night, winding from January at the
 * north pole to December at the south. Neighbouring nights stay neighbours.
 */
export type Vector = readonly [x: number, y: number, z: number];

export type View = { yaw: number; pitch: number };

/** Spacing constant for an even spherical spiral (Rakhmanov, Saff and Zhou). */
const SPIRAL_STEP = 3.6;

/** Half the width of a tile on a moon of radius 1 with a year of tiles on it. */
export const TILE_HALF = 0.086;

/** Half the width of the drawing around a moon of radius 1. */
export const VIEW_EXTENT = 1.14;

/** From the upper left, like a waxing moon. Unit length. */
export const LIGHT: Vector = [-0.545, 0.485, 0.684];

/** Brightness left on the side facing away from the light. */
export const AMBIENT = 0.2;

/** Where the shade starts and full light begins, as the cosine of the angle to the light. */
export const DUSK_LINE = -0.3;
export const FULL_LIGHT = 0.72;

/** The shader in moon-scene.ts repeats this, so the still drawing matches it. */
export function brightness(towardLight: number): number {
  const share = Math.min(1, Math.max(0, (towardLight - DUSK_LINE) / (FULL_LIGHT - DUSK_LINE)));
  return AMBIENT + (1 - AMBIENT) * share * share * (3 - 2 * share);
}

/** Unrecorded tiles come in three shades, scattered so that no pattern shows. */
export const BLANK_SHADES = 3;
export const blankShade = (index: number) => Math.floor(((index * 0.618034) % 1) * BLANK_SHADES);

export const RESTING_VIEW: View = { yaw: 0.6, pitch: 0.42 };

export function nightSpiral(count: number): Vector[] {
  let angle = 0;
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - (2 * index + 1) / count;
    const ring = Math.sqrt(1 - y * y);
    if (index > 0) angle += SPIRAL_STEP / (Math.sqrt(count) * ring);
    return [ring * Math.cos(angle), y, ring * Math.sin(angle)];
  });
}

/** Turns a point on the moon to where it sits for the viewer. z faces them. */
export function rotate([x, y, z]: Vector, { yaw, pitch }: View): Vector {
  const turnedX = x * Math.cos(yaw) + z * Math.sin(yaw);
  const turnedZ = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [turnedX, y * Math.cos(pitch) - turnedZ * Math.sin(pitch), y * Math.sin(pitch) + turnedZ * Math.cos(pitch)];
}

/** The exact inverse of `rotate`. */
export function unrotate([x, y, z]: Vector, { yaw, pitch }: View): Vector {
  const flatY = y * Math.cos(pitch) + z * Math.sin(pitch);
  const flatZ = z * Math.cos(pitch) - y * Math.sin(pitch);
  return [x * Math.cos(yaw) - flatZ * Math.sin(yaw), flatY, x * Math.sin(yaw) + flatZ * Math.cos(yaw)];
}

export const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The tile's sideways and upward directions along the surface. */
export function tileAxes([x, y, z]: Vector): { east: Vector; north: Vector } {
  const ring = Math.hypot(x, z);
  const east: Vector = [z / ring, 0, -x / ring];
  const north: Vector = [y * east[2], z * east[0] - x * east[2], -y * east[0]];
  return { east, north };
}

/** The night under a point on the disc (radius 1, y up), or null outside it. */
export function pickNight(nights: readonly Vector[], x: number, y: number, view: View): number | null {
  const distance = x * x + y * y;
  if (distance > 1) return null;
  const target = unrotate([x, y, Math.sqrt(1 - distance)], view);
  let best = 0;
  let closest = -Infinity;
  nights.forEach((night, index) => {
    const closeness = dot(night, target);
    if (closeness > closest) {
      closest = closeness;
      best = index;
    }
  });
  return best;
}

/** The view that turns a night to face the viewer. */
export function viewFacing([x, y, z]: Vector): View {
  return { yaw: Math.atan2(-x, z), pitch: Math.asin(y) };
}

const STEEPEST_START = 0.9;

/** Opens on one night, without tipping so far that the moon is seen from straight below. */
export function openingView(night: Vector | undefined): View {
  if (!night) return RESTING_VIEW;
  const { yaw, pitch } = viewFacing(night);
  return { yaw, pitch: Math.max(-STEEPEST_START, Math.min(STEEPEST_START, pitch)) };
}
