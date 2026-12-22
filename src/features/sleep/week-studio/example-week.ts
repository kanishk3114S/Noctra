import type { AxisNight } from "../week";

export type WeekNight = AxisNight & { day: string; name: string };

/** A starting point to drag around, always shown as an example. Start is minutes after 6 PM. */
export const EXAMPLE_WEEK: WeekNight[] = [
  { day: "Mon", name: "Monday", start: 330, duration: 465 },
  { day: "Tue", name: "Tuesday", start: 375, duration: 405 },
  { day: "Wed", name: "Wednesday", start: 315, duration: 495 },
  { day: "Thu", name: "Thursday", start: 435, duration: 345 },
  { day: "Fri", name: "Friday", start: 360, duration: 435 },
  { day: "Sat", name: "Saturday", start: 450, duration: 510 },
  { day: "Sun", name: "Sunday", start: 405, duration: 540 },
];
