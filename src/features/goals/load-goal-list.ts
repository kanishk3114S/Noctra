import "server-only";

import { cacheLife } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import { addDays } from "@/lib/dates/local-date";

import { listGoalDays, listGoals } from "./goals";
import { RECENT_DAYS } from "./recent-weeks";

/** Goals split by whether they are archived, with the days the list draws. */
export async function loadGoalList() {
  "use cache: private";
  cacheLife("personal");
  await requireUser();
  // Counted from the UTC date, with a week to spare for people behind it.
  const from = addDays(new Date().toISOString().slice(0, 10), -RECENT_DAYS);
  const [goals, days] = await Promise.all([listGoals(), listGoalDays({ from })]);
  return { active: goals.filter(({ archived_at }) => archived_at === null), archived: goals.filter(({ archived_at }) => archived_at !== null), days };
}
