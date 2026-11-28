CREATE TABLE IF NOT EXISTS public.campus_memberships (
  campus_id uuid NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campus_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_campus_memberships_profile
  ON public.campus_memberships(profile_id);

ALTER TABLE public.campus_memberships ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.user_can_access_campus(target_campus_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles actor
    JOIN public.campuses target ON target.id = target_campus_id
    WHERE actor.id = auth.uid()
      AND (
        actor.role = 'super_admin'
        OR (
          actor.is_active IS TRUE
          AND (
            (
              actor.role IN ('admin', 'nazim')
              AND actor.institution_id = target.institution_id
            )
            OR EXISTS (
              SELECT 1
              FROM public.campus_memberships membership
              WHERE membership.campus_id = target.id
                AND membership.profile_id = actor.id
                AND actor.institution_id = target.institution_id
            )
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.user_can_manage_campus(target_campus_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles actor
    JOIN public.campuses target ON target.id = target_campus_id
    WHERE actor.id = auth.uid()
      AND (
        actor.role = 'super_admin'
        OR (
          actor.is_active IS TRUE
          AND actor.role IN ('admin', 'nazim')
          AND actor.institution_id = target.institution_id
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.user_can_assign_campus_member(
  target_campus_id uuid,
  target_profile_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles actor
    JOIN public.campuses target_campus
      ON target_campus.id = target_campus_id
    JOIN public.profiles target_profile
      ON target_profile.id = target_profile_id
     AND target_profile.institution_id = target_campus.institution_id
    WHERE actor.id = auth.uid()
      AND (
        actor.role = 'super_admin'
        OR (
          actor.is_active IS TRUE
          AND actor.role IN ('admin', 'nazim')
          AND actor.institution_id = target_campus.institution_id
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.user_can_access_campus(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_can_manage_campus(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_can_assign_campus_member(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.user_can_access_campus(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_can_manage_campus(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_can_assign_campus_member(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "campus_memberships_select" ON public.campus_memberships;
CREATE POLICY "campus_memberships_select"
  ON public.campus_memberships
  FOR SELECT
  USING (
    profile_id = auth.uid()
    OR public.user_can_manage_campus(campus_id)
  );

DROP POLICY IF EXISTS "campus_memberships_insert" ON public.campus_memberships;
CREATE POLICY "campus_memberships_insert"
  ON public.campus_memberships
  FOR INSERT
  WITH CHECK (
    public.user_can_assign_campus_member(campus_id, profile_id)
  );

DROP POLICY IF EXISTS "campus_memberships_delete" ON public.campus_memberships;
CREATE POLICY "campus_memberships_delete"
  ON public.campus_memberships
  FOR DELETE
  USING (
    public.user_can_assign_campus_member(campus_id, profile_id)
  );

GRANT SELECT, INSERT, DELETE
  ON public.campus_memberships
  TO authenticated;
