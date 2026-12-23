-- Hand-written: drizzle-kit cannot express functions or grants.

-- Blocking works both ways: neither person sees the other's profile or comments.
-- Reports, moderators and hidden profiles can't be reached by any request, only
-- through the functions below, which check is_moderator() themselves.

REVOKE ALL ON "blocks", "reports", "moderators", "hidden_profiles" FROM PUBLIC, "anonymous", "authenticated";
--> statement-breakpoint
-- No insert: block_person() is the only way in, because the browser never learns anyone's user ID.
GRANT SELECT, DELETE ON "blocks" TO "authenticated";
--> statement-breakpoint
CREATE FUNCTION "public"."blocked_between"(one uuid, other uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT EXISTS (SELECT 1 FROM public.blocks b WHERE (b.blocker_id, b.blocked_id) IN ((one, other), (other, one)))
  $$;
--> statement-breakpoint
CREATE FUNCTION "public"."is_hidden"(person_id uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$ SELECT EXISTS (SELECT 1 FROM public.hidden_profiles h WHERE h.user_id = person_id) $$;
--> statement-breakpoint
-- A comment is out of sight for everyone while its writer and the profile's owner
-- are blocked, and for the reader while they and the writer are.
CREATE FUNCTION "public"."comment_shows"(writer uuid, profile_owner uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$ SELECT NOT public.blocked_between(writer, profile_owner) AND NOT public.blocked_between(writer, auth.user_id()::uuid) $$;
--> statement-breakpoint
-- The one gate, as before, now closed between people who are blocked and for hidden profiles.
CREATE OR REPLACE FUNCTION "public"."visible_profile"(handle text) RETURNS SETOF "public"."profiles"
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT p.* FROM public.profiles p
    WHERE p.username = handle
      AND auth.user_id() IS NOT NULL
      AND (p.id = auth.user_id()::uuid
        OR (p.is_public AND NOT public.is_hidden(p.id) AND NOT public.blocked_between(p.id, auth.user_id()::uuid)))
  $$;
--> statement-breakpoint
-- New: is_hidden, which only the owner ever sees as true.
DROP FUNCTION "public"."person"(text);
--> statement-breakpoint
CREATE FUNCTION "public"."person"(handle text)
  RETURNS TABLE (username text, display_name text, bio text, avatar_id uuid, target_minutes integer, is_public boolean, is_you boolean,
                 shares_notes boolean, shares_goals boolean, can_comment boolean, last_date date, is_hidden boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT p.username, p.display_name, p.bio, a.id, p.sleep_target_minutes, p.is_public, me.is_you,
           p.shares_notes OR me.is_you, p.shares_goals OR me.is_you, p.allows_comments OR me.is_you,
           (SELECT max(s.sleep_date) FROM public.sleep_sessions s WHERE s.user_id = p.id),
           public.is_hidden(p.id)
    FROM public.visible_profile(handle) p
    CROSS JOIN LATERAL (SELECT p.id = auth.user_id()::uuid AS is_you) me
    LEFT JOIN public.avatars a ON a.user_id = p.id
  $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "public"."explore_people"(search_for text, skip_rows integer)
  RETURNS TABLE (username text, display_name text, bio text, avatar_id uuid, target_minutes integer, is_you boolean, last_date date, days jsonb)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    WITH found AS (
      SELECT p.*, (SELECT max(s.sleep_date) FROM public.sleep_sessions s WHERE s.user_id = p.id) AS last_date
      FROM public.profiles p
      WHERE p.is_public
        AND auth.user_id() IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM public.hidden_profiles h WHERE h.user_id = p.id)
        AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE b.blocker_id = auth.user_id()::uuid AND b.blocked_id = p.id)
        AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE b.blocker_id = p.id AND b.blocked_id = auth.user_id()::uuid)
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
-- As before, but counts only the comments the reader would see.
CREATE OR REPLACE FUNCTION "public"."person_sessions"(handle text, before_date date, day_count integer)
  RETURNS TABLE (id uuid, sleep_date date, starts text, ends text, minutes integer, session_type text, quality smallint, note text, comment_count integer)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT s.id, s.sleep_date,
           to_char(s.start_at AT TIME ZONE s.timezone, 'YYYY-MM-DD"T"HH24:MI'),
           to_char(s.end_at AT TIME ZONE s.timezone, 'YYYY-MM-DD"T"HH24:MI'),
           round(extract(epoch FROM s.end_at - s.start_at) / 60)::integer,
           s.session_type, s.quality,
           CASE WHEN p.shares_notes OR p.id = auth.user_id()::uuid THEN s.note END,
           (SELECT count(*) FROM public.comments c WHERE c.session_id = s.id AND public.comment_shows(c.author_id, c.profile_id))::integer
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
-- New: is_yours. A hidden profile's picture and address stay out of its comments too.
DROP FUNCTION "public"."person_comments"(text, uuid, timestamptz);
--> statement-breakpoint
CREATE FUNCTION "public"."person_comments"(handle text, about_session uuid, before_time timestamptz)
  RETURNS TABLE (id uuid, body text, created_at timestamptz, author_name text, author_username text, author_avatar_id uuid, is_owner boolean, is_yours boolean, can_delete boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT c.id, c.body, c.created_at, w.display_name, CASE WHEN w.is_public AND NOT public.is_hidden(w.id) THEN w.username END, a.id, w.id = p.id,
           w.id = auth.user_id()::uuid, auth.user_id()::uuid IN (c.author_id, c.profile_id)
    FROM public.visible_profile(handle) p
    JOIN public.comments c ON c.profile_id = p.id AND c.session_id IS NOT DISTINCT FROM about_session
    JOIN public.profiles w ON w.id = c.author_id
    LEFT JOIN public.avatars a ON a.user_id = w.id AND NOT public.is_hidden(w.id)
    WHERE (before_time IS NULL OR c.created_at < before_time) AND public.comment_shows(c.author_id, c.profile_id)
    ORDER BY c.created_at DESC, c.id
    LIMIT 21
  $$;
--> statement-breakpoint
-- New answer: paused, for someone whose own profile was hidden. They can still write on their own.
CREATE OR REPLACE FUNCTION "public"."add_comment"(handle text, about_session uuid, comment_body text) RETURNS text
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
    IF target.id <> caller AND public.is_hidden(caller) THEN RETURN 'paused'; END IF;
    IF NOT target.allows_comments AND target.id <> caller THEN RETURN 'closed'; END IF;
    -- One at a time per person, so sending many at once can't slip past the limit.
    PERFORM pg_advisory_xact_lock(hashtextextended(caller::text, 0));
    IF (SELECT count(*) FROM public.comments c WHERE c.author_id = caller AND c.created_at > now() - interval '1 hour') >= 30 THEN RETURN 'slow'; END IF;
    INSERT INTO public.comments (profile_id, author_id, session_id, body) VALUES (target.id, caller, about_session, comment_body);
    RETURN 'ok';
  END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "public"."my_new_comments"()
  RETURNS TABLE (id uuid, body text, created_at timestamptz, session_id uuid, sleep_date date, author_name text, author_avatar_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT c.id, c.body, c.created_at, c.session_id, s.sleep_date, w.display_name, a.id
    FROM public.profiles p
    JOIN public.comments c ON c.profile_id = p.id AND c.author_id <> p.id AND c.created_at > p.comments_seen_at
    JOIN public.profiles w ON w.id = c.author_id
    LEFT JOIN public.avatars a ON a.user_id = w.id AND NOT public.is_hidden(w.id)
    LEFT JOIN public.sleep_sessions s ON s.id = c.session_id
    WHERE p.id = auth.user_id()::uuid AND public.comment_shows(c.author_id, c.profile_id)
    ORDER BY c.created_at DESC, c.id
    LIMIT 20
  $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "public"."avatar_image"(avatar uuid) RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT a.image FROM public.avatars a
    WHERE a.id = avatar AND auth.user_id() IS NOT NULL AND (a.user_id = auth.user_id()::uuid OR NOT public.is_hidden(a.user_id))
  $$;
--> statement-breakpoint
-- Whom the caller means: the owner of a profile, or the writer of a comment, but
-- only one they can see and never themselves. Evidence is what it says right now.
CREATE FUNCTION "public"."person_meant"(handle text, about_comment uuid) RETURNS TABLE (person_id uuid, evidence text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT p.id, concat_ws(E'\n', p.display_name, p.bio)
    FROM public.visible_profile(handle) p
    WHERE about_comment IS NULL AND p.id <> auth.user_id()::uuid
    UNION ALL
    SELECT c.author_id, c.body
    FROM public.comments c
    JOIN public.profiles o ON o.id = c.profile_id
    JOIN LATERAL public.visible_profile(o.username) v ON v.id = o.id
    WHERE c.id = about_comment AND c.author_id <> auth.user_id()::uuid AND public.comment_shows(c.author_id, c.profile_id)
  $$;
--> statement-breakpoint
-- Answers ok or gone. Blocking someone twice is fine.
CREATE FUNCTION "public"."block_person"(handle text, about_comment uuid) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
  AS $$
  DECLARE
    target uuid;
  BEGIN
    SELECT m.person_id INTO target FROM public.person_meant(handle, about_comment) m;
    IF target IS NULL THEN RETURN 'gone'; END IF;
    INSERT INTO public.blocks (blocker_id, blocked_id) VALUES (auth.user_id()::uuid, target) ON CONFLICT DO NOTHING;
    RETURN 'ok';
  END $$;
--> statement-breakpoint
CREATE FUNCTION "public"."my_blocks"() RETURNS TABLE (id uuid, name text, username text, created_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT b.id, p.display_name, CASE WHEN p.is_public THEN p.username END, b.created_at
    FROM public.blocks b
    JOIN public.profiles p ON p.id = b.blocked_id
    WHERE b.blocker_id = auth.user_id()::uuid
    ORDER BY b.created_at DESC, b.id
  $$;
--> statement-breakpoint
-- Answers ok, gone, or slow (too many in a day). A second report of the same thing changes nothing while the first is open.
CREATE FUNCTION "public"."report_person"(handle text, about_comment uuid, report_reason text, report_details text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
  AS $$
  DECLARE
    caller uuid := auth.user_id()::uuid;
    target record;
  BEGIN
    SELECT * INTO target FROM public.person_meant(handle, about_comment);
    IF target.person_id IS NULL THEN RETURN 'gone'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(caller::text, 0));
    IF EXISTS (SELECT 1 FROM public.reports r WHERE r.reporter_id = caller AND r.person_id = target.person_id
               AND r.comment_id IS NOT DISTINCT FROM about_comment AND r.status = 'open'
               AND r.subject = CASE WHEN about_comment IS NULL THEN 'profile' ELSE 'comment' END) THEN
      RETURN 'ok';
    END IF;
    IF (SELECT count(*) FROM public.reports r WHERE r.reporter_id = caller AND r.created_at > now() - interval '1 day') >= 20 THEN RETURN 'slow'; END IF;
    INSERT INTO public.reports (reporter_id, person_id, subject, comment_id, evidence, reason, details)
    VALUES (caller, target.person_id, CASE WHEN about_comment IS NULL THEN 'profile' ELSE 'comment' END, about_comment, target.evidence, report_reason, report_details);
    RETURN 'ok';
  END $$;
--> statement-breakpoint
CREATE FUNCTION "public"."is_moderator"() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$ SELECT EXISTS (SELECT 1 FROM public.moderators m WHERE m.user_id = auth.user_id()::uuid) $$;
--> statement-breakpoint
-- Null for everyone who isn't a moderator.
CREATE FUNCTION "public"."open_report_count"() RETURNS integer
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$ SELECT CASE WHEN public.is_moderator() THEN (SELECT count(*)::integer FROM public.reports r WHERE r.status = 'open') END $$;
--> statement-breakpoint
-- Oldest first. Nothing for anyone but a moderator.
CREATE FUNCTION "public"."open_reports"()
  RETURNS TABLE (id uuid, created_at timestamptz, subject text, reason text, details text, evidence text, comment_exists boolean,
                 person_name text, person_username text, person_hidden boolean, reporter_name text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT r.id, r.created_at, r.subject, r.reason, r.details, r.evidence, r.comment_id IS NOT NULL,
           p.display_name, CASE WHEN p.is_public THEN p.username END, public.is_hidden(p.id), w.display_name
    FROM public.reports r
    JOIN public.profiles p ON p.id = r.person_id
    JOIN public.profiles w ON w.id = r.reporter_id
    WHERE r.status = 'open' AND public.is_moderator()
    ORDER BY r.created_at, r.id
    LIMIT 50
  $$;
--> statement-breakpoint
-- dismiss closes one report. remove deletes the comment, hide takes the profile
-- out of sight, and each also closes the other open reports about the same thing.
CREATE FUNCTION "public"."review_report"(report uuid, decision text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
  AS $$
  DECLARE
    target public.reports;
  BEGIN
    IF NOT public.is_moderator() THEN RETURN 'gone'; END IF;
    SELECT * INTO target FROM public.reports r WHERE r.id = report AND r.status = 'open' FOR UPDATE;
    IF target.id IS NULL THEN RETURN 'gone'; END IF;
    IF decision = 'dismiss' THEN
      UPDATE public.reports SET status = 'dismissed' WHERE id = target.id;
    ELSIF decision = 'remove' AND target.comment_id IS NOT NULL THEN
      UPDATE public.reports SET status = 'upheld' WHERE status = 'open' AND comment_id = target.comment_id;
      DELETE FROM public.comments WHERE id = target.comment_id;
    ELSIF decision = 'hide' THEN
      INSERT INTO public.hidden_profiles (user_id) VALUES (target.person_id) ON CONFLICT DO NOTHING;
      UPDATE public.reports SET status = 'upheld'
      WHERE status = 'open' AND (id = target.id OR (person_id = target.person_id AND subject = 'profile'));
    ELSE
      RETURN 'gone';
    END IF;
    RETURN 'ok';
  END $$;
--> statement-breakpoint
CREATE FUNCTION "public"."hidden_people"() RETURNS TABLE (id uuid, name text, created_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT h.user_id, p.display_name, h.created_at
    FROM public.hidden_profiles h
    JOIN public.profiles p ON p.id = h.user_id
    WHERE public.is_moderator()
    ORDER BY h.created_at DESC, h.user_id
  $$;
--> statement-breakpoint
CREATE FUNCTION "public"."show_again"(person_id uuid) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
  AS $$
  BEGIN
    IF NOT public.is_moderator() THEN RETURN 'gone'; END IF;
    DELETE FROM public.hidden_profiles h WHERE h.user_id = person_id;
    RETURN CASE WHEN FOUND THEN 'ok' ELSE 'gone' END;
  END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION
  "public"."blocked_between"(uuid, uuid), "public"."is_hidden"(uuid), "public"."comment_shows"(uuid, uuid), "public"."person_meant"(text, uuid),
  "public"."person"(text), "public"."person_comments"(text, uuid, timestamptz),
  "public"."block_person"(text, uuid), "public"."my_blocks"(), "public"."report_person"(text, uuid, text, text),
  "public"."is_moderator"(), "public"."open_report_count"(), "public"."open_reports"(), "public"."review_report"(uuid, text),
  "public"."hidden_people"(), "public"."show_again"(uuid)
  FROM PUBLIC, "anonymous", "authenticated";
--> statement-breakpoint
-- The first four above are left out: they say who blocked whom, and are only for the functions here.
GRANT EXECUTE ON FUNCTION
  "public"."person"(text), "public"."person_comments"(text, uuid, timestamptz),
  "public"."block_person"(text, uuid), "public"."my_blocks"(), "public"."report_person"(text, uuid, text, text),
  "public"."open_report_count"(), "public"."open_reports"(), "public"."review_report"(uuid, text),
  "public"."hidden_people"(), "public"."show_again"(uuid)
  TO "authenticated";
