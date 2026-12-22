import {
  Bike,
  BookOpen,
  Brain,
  Code,
  Coffee,
  Droplet,
  Dumbbell,
  Footprints,
  GraduationCap,
  Languages,
  Leaf,
  type LucideIcon,
  Music,
  Palette,
  PenLine,
  Target,
  Utensils,
} from "lucide-react";

import type { Goal } from "@/db/types";

import { type GoalIconName, toGoalColor, toGoalIcon } from "./goal";

export const GOAL_ICON: Record<GoalIconName, { icon: LucideIcon; label: string }> = {
  target: { icon: Target, label: "Target" },
  book: { icon: BookOpen, label: "Book" },
  study: { icon: GraduationCap, label: "Study" },
  code: { icon: Code, label: "Code" },
  write: { icon: PenLine, label: "Pen" },
  language: { icon: Languages, label: "Language" },
  music: { icon: Music, label: "Music" },
  art: { icon: Palette, label: "Palette" },
  workout: { icon: Dumbbell, label: "Dumbbell" },
  run: { icon: Footprints, label: "Footprints" },
  bike: { icon: Bike, label: "Bike" },
  mind: { icon: Brain, label: "Mind" },
  nature: { icon: Leaf, label: "Leaf" },
  water: { icon: Droplet, label: "Water" },
  food: { icon: Utensils, label: "Food" },
  coffee: { icon: Coffee, label: "Coffee" },
};

/** A goal's own mark: its icon on a tile of its colour. */
export function GoalIcon({ goal }: { goal: Pick<Goal, "icon" | "color"> }) {
  const { icon: Icon } = GOAL_ICON[toGoalIcon(goal.icon)];
  return (
    <span aria-hidden data-goal-color={toGoalColor(goal.color)} className="grid size-11 shrink-0 place-items-center rounded-md bg-heat-1 text-heat-5">
      <Icon className="size-5" strokeWidth={1.5} />
    </span>
  );
}
