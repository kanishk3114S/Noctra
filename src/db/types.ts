import type { InferInsertModel, InferSelectModel, Table } from "drizzle-orm";

import type { avatars, comments, goalEntries, goals, profiles, sleepSessions } from "./schema";

/** The Data API uses column names, so rows are typed with them too. */
type TableTypes<T extends Table> = {
  Row: InferSelectModel<T, { dbColumnNames: true }>;
  Insert: InferInsertModel<T, { dbColumnNames: true; override: false }>;
  Update: Partial<InferInsertModel<T, { dbColumnNames: true; override: false }>>;
  Relationships: [];
};

/** A public profile as other people see it. */
export type Person = {
  username: string;
  display_name: string;
  bio: string | null;
  avatar_id: string | null;
  target_minutes: number;
  is_public: boolean;
  is_you: boolean;
  shares_notes: boolean;
  shares_goals: boolean;
  can_comment: boolean;
  last_date: string | null;
};

type DayTotal = { date: string; minutes: number };

/** One row of Explore, with up to 28 days of sleep before `last_date`. */
export type PersonSummary = Pick<Person, "username" | "display_name" | "bio" | "avatar_id" | "target_minutes" | "is_you" | "last_date"> & { days: DayTotal[] };

/** `starts` and `ends` are what the clock showed, such as "2026-12-21T23:30". The timezone stays private. */
export type PersonSession = Pick<SleepSession, "id" | "sleep_date" | "session_type" | "quality" | "note"> & { starts: string; ends: string; minutes: number; comment_count: number };

export type PersonGoal = Pick<Goal, "id" | "name" | "icon" | "color" | "tracking_type" | "target_value" | "unit"> & { days: Pick<GoalEntry, "entry_date" | "value">[] };

export type PersonComment = {
  id: string;
  body: string;
  created_at: string;
  author_name: string;
  /** Null while the author's own profile is private. */
  author_username: string | null;
  author_avatar_id: string | null;
  is_owner: boolean;
  can_delete: boolean;
};

export type NewComment = Pick<PersonComment, "id" | "body" | "created_at" | "author_name" | "author_avatar_id"> & { session_id: string | null; sleep_date: string | null };

export type Database = {
  public: {
    Tables: {
      profiles: TableTypes<typeof profiles>;
      sleep_sessions: TableTypes<typeof sleepSessions>;
      goals: TableTypes<typeof goals>;
      goal_entries: TableTypes<typeof goalEntries>;
      avatars: TableTypes<typeof avatars>;
      comments: TableTypes<typeof comments>;
    };
    Views: Record<never, never>;
    /** drizzle/0002_delete_account.sql and drizzle/0004_community.sql */
    Functions: {
      delete_account: { Args: Record<never, never>; Returns: undefined };
      person: { Args: { handle: string }; Returns: Person[] };
      explore_people: { Args: { search_for: string; skip_rows: number }; Returns: PersonSummary[] };
      person_sleep_days: { Args: { handle: string; from_date: string; to_date: string }; Returns: DayTotal[] };
      person_sessions: { Args: { handle: string; before_date: string; day_count: number }; Returns: PersonSession[] };
      person_goals: { Args: { handle: string }; Returns: PersonGoal[] };
      person_comments: { Args: { handle: string; about_session: string | null; before_time: string | null }; Returns: PersonComment[] };
      add_comment: { Args: { handle: string; about_session: string | null; comment_body: string }; Returns: "ok" | "gone" | "closed" | "slow" };
      my_new_comments: { Args: Record<never, never>; Returns: NewComment[] };
      avatar_image: { Args: { avatar: string }; Returns: string | null };
    };
  };
};

export type SleepSession = Database["public"]["Tables"]["sleep_sessions"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type GoalEntry = Database["public"]["Tables"]["goal_entries"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
