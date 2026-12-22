import type { InferInsertModel, InferSelectModel, Table } from "drizzle-orm";

import type { goalEntries, goals, profiles, sleepSessions } from "./schema";

/** The Data API uses column names, so rows are typed with them too. */
type TableTypes<T extends Table> = {
  Row: InferSelectModel<T, { dbColumnNames: true }>;
  Insert: InferInsertModel<T, { dbColumnNames: true; override: false }>;
  Update: Partial<InferInsertModel<T, { dbColumnNames: true; override: false }>>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: TableTypes<typeof profiles>;
      sleep_sessions: TableTypes<typeof sleepSessions>;
      goals: TableTypes<typeof goals>;
      goal_entries: TableTypes<typeof goalEntries>;
    };
    Views: Record<never, never>;
    Functions: { delete_account: { Args: Record<never, never>; Returns: undefined } };
  };
};

export type SleepSession = Database["public"]["Tables"]["sleep_sessions"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type GoalEntry = Database["public"]["Tables"]["goal_entries"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
