import { sql } from "drizzle-orm";
import { authenticatedRole, crudPolicy } from "drizzle-orm/neon";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgPolicy,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * The overlap constraint, triggers and grants cannot be expressed here. They
 * live in drizzle/0001_constraints_triggers_grants.sql. What other people may
 * see goes through the functions in drizzle/0004_community.sql, never through
 * these tables: their policies stay limited to the owner.
 */

/** The verified JWT's `sub` claim. Provided by the Neon Data API. */
const currentUserId = sql`(auth.user_id())::uuid`;

/** Select, insert, update and delete policies, limited to the row's owner. */
function ownerOnly(owner: AnyPgColumn) {
  // The subselect lets Postgres evaluate the claim once per query, not per row.
  const isOwner = sql`(select ${currentUserId}) = ${owner}`;
  return crudPolicy({ role: authenticatedRole, read: isOwner, modify: isOwner }).filter((policy) => policy !== undefined);
}

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
};

export const profiles = pgTable(
  "profiles",
  {
    /** The Managed Better Auth user ID. */
    id: uuid("id").primaryKey().default(currentUserId),
    displayName: text("display_name").notNull(),
    /** IANA name. Null until known: a guessed timezone would misdate nights. */
    timezone: text("timezone"),
    sleepTargetMinutes: integer("sleep_target_minutes").notNull().default(480),
    theme: text("theme").notNull().default("midnight"),
    /** The address of a public profile. Null until chosen. */
    username: text("username").unique("profiles_username_key"),
    bio: text("bio"),
    /** Everything below is off until its owner turns it on. */
    isPublic: boolean("is_public").notNull().default(false),
    sharesNotes: boolean("shares_notes").notNull().default(false),
    sharesGoals: boolean("shares_goals").notNull().default(false),
    allowsComments: boolean("allows_comments").notNull().default(true),
    /** Comments after this are new to the owner. */
    commentsSeenAt: timestamp("comments_seen_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    ...timestamps,
  },
  (table) => [
    check("profiles_display_name_length", sql`char_length(${table.displayName}) between 1 and 80`),
    // Raises an error for a timezone Postgres does not know.
    check("profiles_timezone_valid", sql`${table.timezone} is null or (timestamptz 'epoch' at time zone ${table.timezone}) is not null`),
    check("profiles_sleep_target_range", sql`${table.sleepTargetMinutes} between 1 and 1440`),
    check("profiles_username_format", sql`${table.username} ~ '^[a-z0-9_]{3,24}$'`),
    check("profiles_bio_length", sql`char_length(${table.bio}) <= 280`),
    check("profiles_public_needs_username", sql`not ${table.isPublic} or ${table.username} is not null`),
    ...ownerOnly(table.id),
  ],
);

const ownerId = () =>
  uuid("user_id")
    .notNull()
    .default(currentUserId)
    .references(() => profiles.id, { onDelete: "cascade" });

export const sleepSessions = pgTable(
  "sleep_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    /** The local date the user woke up. */
    sleepDate: date("sleep_date", { mode: "string" }).notNull(),
    startAt: timestamp("start_at", { withTimezone: true, mode: "string" }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true, mode: "string" }).notNull(),
    timezone: text("timezone").notNull(),
    sessionType: text("session_type", { enum: ["main", "nap"] }).notNull(),
    quality: smallint("quality"),
    note: text("note"),
    ...timestamps,
  },
  (table) => [
    // Lets a comment prove that its night belongs to the profile it is on.
    unique("sleep_sessions_id_user_id_key").on(table.id, table.userId),
    index("sleep_sessions_user_date_idx").on(table.userId, table.sleepDate),
    index("sleep_sessions_user_start_idx").on(table.userId, table.startAt),
    check("sleep_sessions_duration", sql`${table.endAt} > ${table.startAt} and ${table.endAt} <= ${table.startAt} + interval '24 hours'`),
    check("sleep_sessions_date_is_waking_date", sql`${table.sleepDate} = (${table.endAt} at time zone ${table.timezone})::date`),
    check("sleep_sessions_type", sql`${table.sessionType} in ('main', 'nap')`),
    check("sleep_sessions_quality_range", sql`${table.quality} between 1 and 5`),
    check("sleep_sessions_note_length", sql`char_length(${table.note}) <= 2000`),
    ...ownerOnly(table.userId),
  ],
);

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    description: text("description"),
    icon: text("icon").notNull(),
    color: text("color").notNull(),
    trackingType: text("tracking_type", { enum: ["boolean", "duration", "count"] }).notNull(),
    targetValue: numeric("target_value", { precision: 10, scale: 2, mode: "number" }),
    unit: text("unit"),
    sortOrder: integer("sort_order").notNull().default(0),
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "string" }),
    ...timestamps,
  },
  (table) => [
    // Lets goal_entries prove that its goal belongs to the same user.
    unique("goals_id_user_id_key").on(table.id, table.userId),
    index("goals_user_order_idx").on(table.userId, table.sortOrder),
    check("goals_name_length", sql`char_length(${table.name}) between 1 and 80`),
    check("goals_description_length", sql`char_length(${table.description}) <= 500`),
    check("goals_tracking_type", sql`${table.trackingType} in ('boolean', 'duration', 'count')`),
    check(
      "goals_target_required",
      sql`${table.trackingType} = 'boolean' or (${table.targetValue} is not null and ${table.targetValue} > 0)`,
    ),
    ...ownerOnly(table.userId),
  ],
);

export const goalEntries = pgTable(
  "goal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    goalId: uuid("goal_id").notNull(),
    userId: uuid("user_id").notNull().default(currentUserId),
    entryDate: date("entry_date", { mode: "string" }).notNull(),
    /** Zero is a recorded miss. A day with no row is simply not recorded. */
    value: numeric("value", { precision: 10, scale: 2, mode: "number" }).notNull(),
    note: text("note"),
    ...timestamps,
  },
  (table) => [
    unique("goal_entries_goal_date_key").on(table.goalId, table.entryDate),
    foreignKey({
      name: "goal_entries_goal_owner_fk",
      columns: [table.goalId, table.userId],
      foreignColumns: [goals.id, goals.userId],
    }).onDelete("cascade"),
    index("goal_entries_user_date_idx").on(table.userId, table.entryDate),
    check("goal_entries_value_not_negative", sql`${table.value} >= 0`),
    check("goal_entries_note_length", sql`char_length(${table.note}) <= 2000`),
    ...ownerOnly(table.userId),
  ],
);

/** Kept apart from profiles, so reading a profile never carries the picture along. */
export const avatars = pgTable(
  "avatars",
  {
    /** New with every picture, so its address can be cached for good. */
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId().unique("avatars_user_id_key"),
    /** A small square JPEG, base64. */
    image: text("image").notNull(),
    createdAt: timestamps.createdAt,
  },
  (table) => [check("avatars_image_is_small_jpeg", sql`${table.image} like '/9j/%' and char_length(${table.image}) <= 120000`), ...ownerOnly(table.userId)],
);

/**
 * Written through add_comment() only, which checks that the profile is open for
 * comments. Both the writer and the owner of the profile can remove one.
 */
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    /** The night it is about. Null is about the profile as a whole. */
    sessionId: uuid("session_id"),
    body: text("body").notNull(),
    createdAt: timestamps.createdAt,
  },
  (table) => {
    const isInvolved = sql`(select ${currentUserId}) in (${table.authorId}, ${table.profileId})`;
    return [
      foreignKey({
        name: "comments_session_owner_fk",
        columns: [table.sessionId, table.profileId],
        foreignColumns: [sleepSessions.id, sleepSessions.userId],
      }).onDelete("cascade"),
      index("comments_profile_created_idx").on(table.profileId, table.createdAt),
      index("comments_author_created_idx").on(table.authorId, table.createdAt),
      index("comments_session_idx").on(table.sessionId),
      check("comments_body_length", sql`char_length(${table.body}) between 1 and 1000`),
      pgPolicy("comments_select", { for: "select", to: authenticatedRole, using: isInvolved }),
      pgPolicy("comments_delete", { for: "delete", to: authenticatedRole, using: isInvolved }),
    ];
  },
);
