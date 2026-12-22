-- Hand-written: drizzle-kit cannot express exclusion constraints, triggers or grants.

-- One person cannot be asleep twice at once. The default range bounds exclude
-- the end, so a nap may start the minute a night ends.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "sleep_sessions" ADD CONSTRAINT "sleep_sessions_no_overlap"
  EXCLUDE USING gist ("user_id" WITH =, tstzrange("start_at", "end_at") WITH &&);
--> statement-breakpoint
CREATE FUNCTION "public"."set_updated_at"() RETURNS trigger
  LANGUAGE plpgsql SET search_path = ''
  AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "profiles_set_updated_at" BEFORE UPDATE ON "profiles" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();
--> statement-breakpoint
CREATE TRIGGER "sleep_sessions_set_updated_at" BEFORE UPDATE ON "sleep_sessions" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();
--> statement-breakpoint
CREATE TRIGGER "goals_set_updated_at" BEFORE UPDATE ON "goals" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();
--> statement-breakpoint
CREATE TRIGGER "goal_entries_set_updated_at" BEFORE UPDATE ON "goal_entries" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();
--> statement-breakpoint
-- Policies filter rows; grants decide who may touch the table at all. Start from
-- nothing so access never depends on the options chosen in the Neon Console.
REVOKE ALL ON "profiles", "sleep_sessions", "goals", "goal_entries" FROM PUBLIC, "anonymous", "authenticated";
--> statement-breakpoint
GRANT USAGE ON SCHEMA "public" TO "authenticated";
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "profiles", "sleep_sessions", "goals", "goal_entries" TO "authenticated";
