CREATE TABLE "goal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"user_id" uuid DEFAULT (auth.user_id())::uuid NOT NULL,
	"entry_date" date NOT NULL,
	"value" numeric(10, 2) NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goal_entries_goal_date_key" UNIQUE("goal_id","entry_date"),
	CONSTRAINT "goal_entries_value_not_negative" CHECK ("goal_entries"."value" >= 0),
	CONSTRAINT "goal_entries_note_length" CHECK (char_length("goal_entries"."note") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "goal_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT (auth.user_id())::uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"icon" text NOT NULL,
	"color" text NOT NULL,
	"tracking_type" text NOT NULL,
	"target_value" numeric(10, 2),
	"unit" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goals_id_user_id_key" UNIQUE("id","user_id"),
	CONSTRAINT "goals_name_length" CHECK (char_length("goals"."name") between 1 and 80),
	CONSTRAINT "goals_description_length" CHECK (char_length("goals"."description") <= 500),
	CONSTRAINT "goals_tracking_type" CHECK ("goals"."tracking_type" in ('boolean', 'duration', 'count')),
	CONSTRAINT "goals_target_required" CHECK ("goals"."tracking_type" = 'boolean' or ("goals"."target_value" is not null and "goals"."target_value" > 0))
);
--> statement-breakpoint
ALTER TABLE "goals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT (auth.user_id())::uuid NOT NULL,
	"display_name" text NOT NULL,
	"timezone" text,
	"sleep_target_minutes" integer DEFAULT 480 NOT NULL,
	"theme" text DEFAULT 'midnight' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_display_name_length" CHECK (char_length("profiles"."display_name") between 1 and 80),
	CONSTRAINT "profiles_timezone_valid" CHECK ("profiles"."timezone" is null or (timestamptz 'epoch' at time zone "profiles"."timezone") is not null),
	CONSTRAINT "profiles_sleep_target_range" CHECK ("profiles"."sleep_target_minutes" between 1 and 1440)
);
--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sleep_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT (auth.user_id())::uuid NOT NULL,
	"sleep_date" date NOT NULL,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone NOT NULL,
	"timezone" text NOT NULL,
	"session_type" text NOT NULL,
	"quality" smallint,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sleep_sessions_duration" CHECK ("sleep_sessions"."end_at" > "sleep_sessions"."start_at" and "sleep_sessions"."end_at" <= "sleep_sessions"."start_at" + interval '24 hours'),
	CONSTRAINT "sleep_sessions_date_is_waking_date" CHECK ("sleep_sessions"."sleep_date" = ("sleep_sessions"."end_at" at time zone "sleep_sessions"."timezone")::date),
	CONSTRAINT "sleep_sessions_type" CHECK ("sleep_sessions"."session_type" in ('main', 'nap')),
	CONSTRAINT "sleep_sessions_quality_range" CHECK ("sleep_sessions"."quality" between 1 and 5),
	CONSTRAINT "sleep_sessions_note_length" CHECK (char_length("sleep_sessions"."note") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "sleep_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "goal_entries" ADD CONSTRAINT "goal_entries_goal_owner_fk" FOREIGN KEY ("goal_id","user_id") REFERENCES "public"."goals"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sleep_sessions" ADD CONSTRAINT "sleep_sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_entries_user_date_idx" ON "goal_entries" USING btree ("user_id","entry_date");--> statement-breakpoint
CREATE INDEX "goals_user_order_idx" ON "goals" USING btree ("user_id","sort_order");--> statement-breakpoint
CREATE INDEX "sleep_sessions_user_date_idx" ON "sleep_sessions" USING btree ("user_id","sleep_date");--> statement-breakpoint
CREATE INDEX "sleep_sessions_user_start_idx" ON "sleep_sessions" USING btree ("user_id","start_at");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "goal_entries" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((select (auth.user_id())::uuid) = "goal_entries"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "goal_entries" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((select (auth.user_id())::uuid) = "goal_entries"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "goal_entries" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((select (auth.user_id())::uuid) = "goal_entries"."user_id") WITH CHECK ((select (auth.user_id())::uuid) = "goal_entries"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "goal_entries" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((select (auth.user_id())::uuid) = "goal_entries"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "goals" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((select (auth.user_id())::uuid) = "goals"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "goals" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((select (auth.user_id())::uuid) = "goals"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "goals" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((select (auth.user_id())::uuid) = "goals"."user_id") WITH CHECK ((select (auth.user_id())::uuid) = "goals"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "goals" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((select (auth.user_id())::uuid) = "goals"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "profiles" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((select (auth.user_id())::uuid) = "profiles"."id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "profiles" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((select (auth.user_id())::uuid) = "profiles"."id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "profiles" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((select (auth.user_id())::uuid) = "profiles"."id") WITH CHECK ((select (auth.user_id())::uuid) = "profiles"."id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "profiles" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((select (auth.user_id())::uuid) = "profiles"."id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "sleep_sessions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((select (auth.user_id())::uuid) = "sleep_sessions"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "sleep_sessions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((select (auth.user_id())::uuid) = "sleep_sessions"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "sleep_sessions" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((select (auth.user_id())::uuid) = "sleep_sessions"."user_id") WITH CHECK ((select (auth.user_id())::uuid) = "sleep_sessions"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "sleep_sessions" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((select (auth.user_id())::uuid) = "sleep_sessions"."user_id");