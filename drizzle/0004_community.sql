-- Hand-written: drizzle-kit cannot express functions, triggers or grants.

-- Row Level Security on every table stays limited to the owner. What other
-- people may see comes only from the functions below. They run as the owner of
-- the tables, so each one asks visible_profile() first and names the columns it
-- gives away: never an email, a timezone or anything of a private profile.

REVOKE ALL ON "avatars", "comments" FROM PUBLIC, "anonymous", "authenticated";
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "avatars" TO "authenticated";
--> statement-breakpoint
-- No insert: add_comment() is the only way in. No update: a comment can be removed, not rewritten.
GRANT SELECT, DELETE ON "comments" TO "authenticated";
--> statement-breakpoint
-- The one gate: a public profile for anyone signed in, and always your own.
CREATE FUNCTION "public"."visible_profile"(handle text) RETURNS SETOF "public"."profiles"
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT p.* FROM public.profiles p
    WHERE p.username = handle
      AND auth.user_id() IS NOT NULL
      AND (p.is_public OR p.id = auth.user_id()::uuid)
  $$;
--> statement-breakpoint
-- One person, with the last 30 days in figures.
CREATE FUNCTION "public"."person"(handle text)
  RETURNS TABLE (username text, display_name text, bio text, avatar_id uuid, target_minutes integer, is_public boolean, is_you boolean,
                 shares_notes boolean, shares_goals boolean, can_comment boolean, last_date date)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT p.username, p.display_name, p.bio, a.id, p.sleep_target_minutes, p.is_public, me.is_you,
           p.shares_notes OR me.is_you, p.shares_goals OR me.is_you, p.allows_comments OR me.is_you,
           (SELECT max(s.sleep_date) FROM public.sleep_sessions s WHERE s.user_id = p.id)
    FROM public.visible_profile(handle) p
    CROSS JOIN LATERAL (SELECT p.id = auth.user_id()::uuid AS is_you) me
    LEFT JOIN public.avatars a ON a.user_id = p.id
  $$;
--> statement-breakpoint
-- Public profiles, whoever slept last first. One row more than a page says whether there is another.
CREATE FUNCTION "public"."explore_people"(search_for text, skip_rows integer)
  RETURNS TABLE (username text, display_name text, bio text, avatar_id uuid, target_minutes integer, is_you boolean, last_date date, days jsonb)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    WITH found AS (
      SELECT p.*, (SELECT max(s.sleep_date) FROM public.sleep_sessions s WHERE s.user_id = p.id) AS last_date
      FROM public.profiles p
      WHERE p.is_public
        AND auth.user_id() IS NOT NULL
        AND (coalesce(search_for, '') = ''
          OR strpos(p.username, lower(search_for)) > 0
          OR strpos(lower(p.display_name), lower(search_for)) > 0)
      ORDER BY last_date DESC NULLS LAST, p.username
      LIMIT 25 OFFSET greatest(skip_rows, 0)
    )
    SELECT f.username, f.display_name, f.bio, a.id, f.sleep_target_minutes, f.id = auth.user_id()::uuid, f.last_date, coalesce(d.days, '[]'::jsonb)
    FROM found f
    LEFT JOIN public.avatars a ON a.user_id = f.id
    LEFT JOIN LATERAL (
      SELECT jsonb_agg(jsonb_build_object('date', t.sleep_date, 'minutes', t.minutes) ORDER BY t.sleep_date) AS days
      FROM (
        SELECT s.sleep_date, sum(round(extract(epoch FROM s.end_at - s.start_at) / 60))::integer AS minutes
        FROM public.sleep_sessions s
        WHERE s.user_id = f.id AND s.sleep_date > f.last_date - 28
        GROUP BY s.sleep_date
      ) t
    ) d ON true
    ORDER BY f.last_date DESC NULLS LAST, f.username
  $$;
--> statement-breakpoint
-- Total sleep per date, for the moon and the calendar. At most about a year at a time.
CREATE FUNCTION "public"."person_sleep_days"(handle text, from_date date, to_date date)
  RETURNS TABLE (date date, minutes integer)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT s.sleep_date, sum(round(extract(epoch FROM s.end_at - s.start_at) / 60))::integer
    FROM public.visible_profile(handle) p
    JOIN public.sleep_sessions s ON s.user_id = p.id
    WHERE s.sleep_date BETWEEN from_date AND least(to_date, from_date + 400)
    GROUP BY s.sleep_date
    ORDER BY s.sleep_date
  $$;
--> statement-breakpoint
-- Every sleep of the latest days before a date. Times are what the clock showed, so the timezone stays private.
CREATE FUNCTION "public"."person_sessions"(handle text, before_date date, day_count integer)
  RETURNS TABLE (id uuid, sleep_date date, starts text, ends text, minutes integer, session_type text, quality smallint, note text, comment_count integer)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT s.id, s.sleep_date,
           to_char(s.start_at AT TIME ZONE s.timezone, 'YYYY-MM-DD"T"HH24:MI'),
           to_char(s.end_at AT TIME ZONE s.timezone, 'YYYY-MM-DD"T"HH24:MI'),
           round(extract(epoch FROM s.end_at - s.start_at) / 60)::integer,
           s.session_type, s.quality,
           CASE WHEN p.shares_notes OR p.id = auth.user_id()::uuid THEN s.note END,
           (SELECT count(*) FROM public.comments c WHERE c.session_id = s.id)::integer
    FROM public.visible_profile(handle) p
    JOIN public.sleep_sessions s ON s.user_id = p.id
    WHERE s.sleep_date IN (
      SELECT DISTINCT r.sleep_date FROM public.sleep_sessions r
      WHERE r.user_id = p.id AND r.sleep_date < before_date
      ORDER BY r.sleep_date DESC LIMIT least(greatest(day_count, 1), 31)
    )
    ORDER BY s.sleep_date DESC, s.end_at
  $$;
--> statement-breakpoint
-- Active goals with their last 13 weeks, only where the owner shares them. Notes on goals are never shared.
CREATE FUNCTION "public"."person_goals"(handle text)
  RETURNS TABLE (id uuid, name text, icon text, color text, tracking_type text, target_value numeric, unit text, days jsonb)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT g.id, g.name, g.icon, g.color, g.tracking_type, g.target_value, g.unit,
           coalesce((SELECT jsonb_agg(jsonb_build_object('entry_date', e.entry_date, 'value', e.value) ORDER BY e.entry_date)
                     FROM public.goal_entries e WHERE e.goal_id = g.id AND e.entry_date >= current_date - 92), '[]'::jsonb)
    FROM public.visible_profile(handle) p
    JOIN public.goals g ON g.user_id = p.id
    WHERE g.archived_at IS NULL AND (p.shares_goals OR p.id = auth.user_id()::uuid)
    ORDER BY g.sort_order, g.created_at
  $$;
--> statement-breakpoint
-- The newest comments on a profile, or on one of its nights. An author's address is given only if their profile is public.
CREATE FUNCTION "public"."person_comments"(handle text, about_session uuid, before_time timestamptz)
  RETURNS TABLE (id uuid, body text, created_at timestamptz, author_name text, author_username text, author_avatar_id uuid, is_owner boolean, can_delete boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT c.id, c.body, c.created_at, w.display_name, CASE WHEN w.is_public THEN w.username END, a.id, w.id = p.id,
           auth.user_id()::uuid IN (c.author_id, c.profile_id)
    FROM public.visible_profile(handle) p
    JOIN public.comments c ON c.profile_id = p.id AND c.session_id IS NOT DISTINCT FROM about_session
    JOIN public.profiles w ON w.id = c.author_id
    LEFT JOIN public.avatars a ON a.user_id = w.id
    WHERE before_time IS NULL OR c.created_at < before_time
    ORDER BY c.created_at DESC, c.id
    LIMIT 21
  $$;
--> statement-breakpoint
-- Answers what happened: ok, gone (no such profile or night), closed, or slow (too many in an hour).
CREATE FUNCTION "public"."add_comment"(handle text, about_session uuid, comment_body text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
  AS $$
  DECLARE
    caller uuid := auth.user_id()::uuid;
    target public.profiles;
  BEGIN
    SELECT * INTO target FROM public.visible_profile(handle);
    IF target.id IS NULL THEN RETURN 'gone'; END IF;
    IF about_session IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.sleep_sessions s WHERE s.id = about_session AND s.user_id = target.id) THEN
      RETURN 'gone';
    END IF;
    IF NOT target.allows_comments AND target.id <> caller THEN RETURN 'closed'; END IF;
    -- One at a time per person, so sending many at once can't slip past the limit.
    PERFORM pg_advisory_xact_lock(hashtextextended(caller::text, 0));
    IF (SELECT count(*) FROM public.comments c WHERE c.author_id = caller AND c.created_at > now() - interval '1 hour') >= 30 THEN RETURN 'slow'; END IF;
    INSERT INTO public.comments (profile_id, author_id, session_id, body) VALUES (target.id, caller, about_session, comment_body);
    RETURN 'ok';
  END $$;
--> statement-breakpoint
-- What others wrote to you since you last looked, on whichever night it is.
CREATE FUNCTION "public"."my_new_comments"()
  RETURNS TABLE (id uuid, body text, created_at timestamptz, session_id uuid, sleep_date date, author_name text, author_avatar_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT c.id, c.body, c.created_at, c.session_id, s.sleep_date, w.display_name, a.id
    FROM public.profiles p
    JOIN public.comments c ON c.profile_id = p.id AND c.author_id <> p.id AND c.created_at > p.comments_seen_at
    JOIN public.profiles w ON w.id = c.author_id
    LEFT JOIN public.avatars a ON a.user_id = w.id
    LEFT JOIN public.sleep_sessions s ON s.id = c.session_id
    WHERE p.id = auth.user_id()::uuid
    ORDER BY c.created_at DESC, c.id
    LIMIT 20
  $$;
--> statement-breakpoint
-- The random ID is the key: it is only handed out by the functions above.
CREATE FUNCTION "public"."avatar_image"(avatar uuid) RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$ SELECT a.image FROM public.avatars a WHERE a.id = avatar AND auth.user_id() IS NOT NULL $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION
  "public"."visible_profile"(text), "public"."person"(text), "public"."explore_people"(text, integer), "public"."person_sleep_days"(text, date, date),
  "public"."person_sessions"(text, date, integer), "public"."person_goals"(text), "public"."person_comments"(text, uuid, timestamptz),
  "public"."add_comment"(text, uuid, text), "public"."my_new_comments"(), "public"."avatar_image"(uuid)
  FROM PUBLIC, "anonymous", "authenticated";
--> statement-breakpoint
-- visible_profile() is left out: it returns whole rows and is only for the functions here.
GRANT EXECUTE ON FUNCTION
  "public"."person"(text), "public"."explore_people"(text, integer), "public"."person_sleep_days"(text, date, date),
  "public"."person_sessions"(text, date, integer), "public"."person_goals"(text), "public"."person_comments"(text, uuid, timestamptz),
  "public"."add_comment"(text, uuid, text), "public"."my_new_comments"(), "public"."avatar_image"(uuid)
  TO "authenticated";
