-- Hand-written: drizzle-kit cannot express functions.

-- Removes the caller, their login and everything they recorded, all or nothing.
-- Neon Auth has no endpoint for this. It runs as the owner because the app's role
-- can't reach neon_auth, so it takes no arguments: the verified token alone says
-- who is deleted.
CREATE FUNCTION "public"."delete_account"() RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
  AS $$
  DECLARE
    caller uuid := auth.user_id()::uuid;
  BEGIN
    IF caller IS NULL THEN
      RAISE EXCEPTION 'No signed-in user' USING ERRCODE = '42501';
    END IF;
    DELETE FROM public.profiles WHERE id = caller;
    DELETE FROM neon_auth."user" WHERE id = caller;
  END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."delete_account"() FROM PUBLIC, "anonymous", "authenticated";
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "public"."delete_account"() TO "authenticated";
