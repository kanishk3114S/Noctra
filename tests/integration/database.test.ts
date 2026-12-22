/**
 * Runs the real migrations on real Postgres (PGlite, in process). The parts Neon
 * provides, meaning the roles and auth.user_id(), are SIMULATED below. That a
 * live Data API enforces the same rules is proven by tests/neon, not here.
 */
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";
const TABLES = ["profiles", "sleep_sessions", "goals", "goal_entries"];

const SIMULATED_NEON = `
  create role authenticated nologin;
  create role anonymous nologin;
  create schema auth;
  create function auth.user_id() returns text language sql stable
    as $$ select nullif(current_setting('request.jwt.claims', true), '')::json->>'sub' $$;
  grant usage on schema auth to authenticated, anonymous;
  create schema neon_auth;
  create table neon_auth."user" (id uuid primary key);
  -- The most permissive setup, to show the migration locks it down by itself.
  grant usage on schema public to authenticated, anonymous;
  alter default privileges in schema public grant all on tables to authenticated, anonymous;
  alter default privileges in schema public grant execute on functions to authenticated, anonymous;
`;

const NIGHT = `insert into sleep_sessions (sleep_date, start_at, end_at, timezone, session_type)`;

let db: PGlite;

/** Runs one statement the way the Data API does: SET ROLE plus the JWT claims. */
function as(sub: string | null, sql: string, role = "authenticated") {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(sub ? { sub, role } : { role })]);
    await tx.exec(`set local role ${role}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

beforeAll(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(SIMULATED_NEON);
  await migrate(drizzle(db), { migrationsFolder: "drizzle" });
}, 60_000);

afterAll(() => db.close());

beforeEach(async () => {
  await db.exec("truncate profiles cascade");
  await as(ALICE, "insert into profiles (display_name) values ('Alice')");
  await as(BOB, "insert into profiles (display_name) values ('Bob')");
});

describe("row level security", () => {
  it("is on for every table, with one policy per operation", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean; commands: string }>(`
      select c.relname, c.relrowsecurity, string_agg(p.cmd, ',' order by p.cmd) as commands
      from pg_class c left join pg_policies p on p.tablename = c.relname
      where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' group by 1, 2`);
    expect(rows.map((row) => row.relname).sort()).toEqual([...TABLES].sort());
    for (const row of rows) expect(row).toMatchObject({ relrowsecurity: true, commands: "DELETE,INSERT,SELECT,UPDATE" });
  });

  it("takes the profile ID from the token and shows only that profile", async () => {
    const { rows } = await as(ALICE, "select id, display_name, timezone, sleep_target_minutes from profiles");
    expect(rows).toEqual([{ id: ALICE, display_name: "Alice", timezone: null, sleep_target_minutes: 480 }]);
  });

  it("hides, and refuses changes to, another user's rows in every table", async () => {
    await as(ALICE, `${NIGHT} values ('2026-12-22', '2026-12-21T23:30Z', '2026-12-22T07:30Z', 'UTC', 'main')`);
    await as(ALICE, "insert into goals (name, icon, color, tracking_type) values ('Workout', 'dumbbell', 'mint', 'boolean')");
    await as(ALICE, "insert into goal_entries (goal_id, entry_date, value) select id, '2026-12-22', 1 from goals");

    for (const table of TABLES) {
      const owner = table === "profiles" ? "id" : "user_id";
      expect((await as(ALICE, `select * from ${table}`)).rows, table).toHaveLength(1);
      expect((await as(BOB, `select * from ${table} where ${owner} = '${ALICE}'`)).rows, table).toHaveLength(0);
      expect((await as(BOB, `update ${table} set created_at = now() where ${owner} = '${ALICE}'`)).affectedRows, table).toBe(0);
      expect((await as(BOB, `delete from ${table} where ${owner} = '${ALICE}'`)).affectedRows, table).toBe(0);
    }
  });

  it("refuses rows written for, or handed to, someone else", async () => {
    const denied = /row-level security/;
    await expect(as(BOB, `insert into goals (user_id, name, icon, color, tracking_type) values ('${ALICE}', 'x', 'x', 'x', 'boolean')`)).rejects.toThrow(denied);
    await as(BOB, "insert into goals (name, icon, color, tracking_type) values ('Read', 'book', 'mint', 'boolean')");
    await expect(as(BOB, `update goals set user_id = '${ALICE}'`)).rejects.toThrow(denied);
  });

  it("gives nothing to a token without a user, and no table access to anonymous", async () => {
    for (const table of TABLES) {
      expect((await as(null, `select * from ${table}`)).rows, table).toHaveLength(0);
      await expect(as(ALICE, `select * from ${table}`, "anonymous"), table).rejects.toThrow(/permission denied/);
    }
    await expect(as(null, "insert into profiles (display_name) values ('Nobody')")).rejects.toThrow();
  });
});

describe("sleep sessions", () => {
  const save = (user: string, date: string, start: string, end: string, zone = "UTC", type = "main") =>
    as(user, `${NIGHT} values ('${date}', '${start}', '${end}', '${zone}', '${type}')`);

  it("rejects overlap for one user, but allows back-to-back sessions and other users", async () => {
    await save(ALICE, "2026-12-22", "2026-12-21T23:30Z", "2026-12-22T07:30Z");
    await expect(save(ALICE, "2026-12-22", "2026-12-22T07:00Z", "2026-12-22T08:00Z")).rejects.toThrow(/sleep_sessions_no_overlap/);
    await save(ALICE, "2026-12-22", "2026-12-22T07:30Z", "2026-12-22T08:00Z", "UTC", "nap");
    await save(BOB, "2026-12-22", "2026-12-21T23:30Z", "2026-12-22T07:30Z");
  });

  it("requires the local waking date, a real timezone and at most 24 hours", async () => {
    // 20:00 UTC is already the next day in Kolkata.
    await save(ALICE, "2026-12-23", "2026-12-22T17:00Z", "2026-12-22T20:00Z", "Asia/Kolkata");
    await expect(save(BOB, "2026-12-22", "2026-12-22T17:00Z", "2026-12-22T20:00Z", "Asia/Kolkata")).rejects.toThrow(/waking_date/);
    await expect(save(BOB, "2026-12-22", "2026-12-22T01:00Z", "2026-12-22T02:00Z", "Mars/Base")).rejects.toThrow(/time zone/);
    await expect(save(BOB, "2026-12-23", "2026-12-22T01:00Z", "2026-12-23T01:01Z")).rejects.toThrow(/duration/);
    await expect(save(BOB, "2026-12-22", "2026-12-22T02:00Z", "2026-12-22T02:00Z")).rejects.toThrow(/duration/);
  });
});

describe("goals", () => {
  it("requires a target except for yes or no goals", async () => {
    const add = (type: string, target: string) =>
      as(ALICE, `insert into goals (name, icon, color, tracking_type, target_value) values ('Read', 'book', 'mint', '${type}', ${target})`);
    await add("boolean", "null");
    await add("duration", "30");
    await expect(add("duration", "null")).rejects.toThrow(/goals_target_required/);
    await expect(add("count", "0")).rejects.toThrow(/goals_target_required/);
  });

  it("keeps one entry per day, on the owner's own goal only", async () => {
    const { rows } = await as(ALICE, "insert into goals (name, icon, color, tracking_type) values ('Workout', 'dumbbell', 'mint', 'boolean') returning id");
    const add = (user: string, date: string) => as(user, `insert into goal_entries (goal_id, entry_date, value) values ('${rows[0]?.id}', '${date}', 0)`);
    await add(ALICE, "2026-12-22");
    await expect(add(ALICE, "2026-12-22")).rejects.toThrow(/goal_entries_goal_date_key/);
    await expect(add(BOB, "2026-12-23")).rejects.toThrow(/goal_entries_goal_owner_fk/);
  });
});

it("updates updated_at, and removes everything with the profile", async () => {
  await as(ALICE, "insert into goals (name, icon, color, tracking_type) values ('Workout', 'dumbbell', 'mint', 'boolean')");
  await as(ALICE, "insert into goal_entries (goal_id, entry_date, value) select id, '2026-12-22', 1 from goals");
  await as(ALICE, `${NIGHT} values ('2026-12-22', '2026-12-21T23:30Z', '2026-12-22T07:30Z', 'UTC', 'main')`);

  const { rows } = await as(ALICE, "update profiles set theme = 'midnight' returning updated_at > created_at as moved");
  expect(rows).toEqual([{ moved: true }]);

  await as(ALICE, "delete from profiles");
  for (const table of TABLES) {
    const owner = table === "profiles" ? "id" : "user_id";
    expect((await db.query(`select 1 from ${table} where ${owner} = '${ALICE}'`)).rows, table).toHaveLength(0);
  }
  expect((await db.query("select 1 from profiles")).rows).toHaveLength(1);
});

describe("account deletion", () => {
  const logins = async () => (await db.query<{ id: string }>('select id from neon_auth."user" order by id')).rows.map(({ id }) => id);

  beforeEach(async () => {
    await db.exec(`truncate neon_auth."user"; insert into neon_auth."user" values ('${ALICE}'), ('${BOB}')`);
    for (const user of [ALICE, BOB]) await as(user, `${NIGHT} values ('2026-12-22', '2026-12-21T23:30Z', '2026-12-22T07:30Z', 'UTC', 'main')`);
  });

  it("removes the caller's login and rows, and nobody else's", async () => {
    await as(ALICE, "select delete_account()");
    expect(await logins()).toEqual([BOB]);
    expect((await db.query("select id from profiles")).rows).toEqual([{ id: BOB }]);
    expect((await db.query("select user_id from sleep_sessions")).rows).toEqual([{ user_id: BOB }]);
  });

  it("refuses anyone without a user, and never opens the login table itself", async () => {
    await expect(as(null, "select delete_account()")).rejects.toThrow(/No signed-in user/);
    await expect(as(ALICE, "select delete_account()", "anonymous")).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, 'delete from neon_auth."user"')).rejects.toThrow(/permission denied/);
    expect(await logins()).toEqual([ALICE, BOB]);
  });
});
