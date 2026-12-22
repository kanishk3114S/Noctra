/** 0 is untracked. 1 to 5 are shares of the daily target, PRD 6.5. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4 | 5;

/** Shared by sleep and goals. A recorded zero is level 1, never level 0. */
export function heatLevel(value: number | null, target: number): HeatLevel {
  if (value === null) return 0;
  const percent = Math.round((value / target) * 100);
  if (percent < 50) return 1;
  if (percent < 75) return 2;
  if (percent < 90) return 3;
  if (percent < 110) return 4;
  return 5;
}
