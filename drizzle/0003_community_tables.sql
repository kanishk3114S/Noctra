CREATE TABLE "avatars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT (auth.user_id())::uuid NOT NULL,
	"image" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "avatars_user_id_key" UNIQUE("user_id"),
	CONSTRAINT "avatars_image_is_small_jpeg" CHECK ("avatars"."image" like '/9j/%' and char_length("avatars"."image") <= 120000)
);
--> statement-breakpoint
ALTER TABLE "avatars" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"session_id" uuid,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comments_body_length" CHECK (char_length("comments"."body") between 1 and 1000)
);
--> statement-breakpoint
ALTER TABLE "comments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "is_public" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "shares_notes" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "shares_goals" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "allows_comments" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "comments_seen_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "avatars" ADD CONSTRAINT "avatars_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_author_id_profiles_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Moved up by hand: the next constraint refers to it.
ALTER TABLE "sleep_sessions" ADD CONSTRAINT "sleep_sessions_id_user_id_key" UNIQUE("id","user_id");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_session_owner_fk" FOREIGN KEY ("session_id","profile_id") REFERENCES "public"."sleep_sessions"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_profile_created_idx" ON "comments" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE INDEX "comments_author_created_idx" ON "comments" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX "comments_session_idx" ON "comments" USING btree ("session_id");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_username_key" UNIQUE("username");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_username_format" CHECK ("profiles"."username" ~ '^[a-z0-9_]{3,24}$');--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_bio_length" CHECK (char_length("profiles"."bio") <= 280);--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_public_needs_username" CHECK (not "profiles"."is_public" or "profiles"."username" is not null);--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "avatars" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((select (auth.user_id())::uuid) = "avatars"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "avatars" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((select (auth.user_id())::uuid) = "avatars"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "avatars" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((select (auth.user_id())::uuid) = "avatars"."user_id") WITH CHECK ((select (auth.user_id())::uuid) = "avatars"."user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "avatars" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((select (auth.user_id())::uuid) = "avatars"."user_id");--> statement-breakpoint
CREATE POLICY "comments_select" ON "comments" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((select (auth.user_id())::uuid) in ("comments"."author_id", "comments"."profile_id"));--> statement-breakpoint
CREATE POLICY "comments_delete" ON "comments" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((select (auth.user_id())::uuid) in ("comments"."author_id", "comments"."profile_id"));