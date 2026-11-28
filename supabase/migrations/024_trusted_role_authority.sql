ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (
    role IN (
      'super_admin',
      'admin',
      'nazim',
      'teacher',
      'student',
      'parent',
      'accountant',
      'receptionist'
    )
  );

CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT profile.role
  FROM public.profiles profile
  WHERE profile.id = auth.uid()
    AND profile.is_active IS TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles profile
    WHERE profile.id = auth.uid()
      AND profile.is_active IS TRUE
      AND profile.role IN ('admin', 'nazim', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles profile
    WHERE profile.id = auth.uid()
      AND profile.is_active IS TRUE
      AND profile.role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_accountant()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles profile
    WHERE profile.id = auth.uid()
      AND profile.is_active IS TRUE
      AND profile.role IN ('accountant', 'admin', 'nazim', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_receptionist()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles profile
    WHERE profile.id = auth.uid()
      AND profile.is_active IS TRUE
      AND profile.role IN ('receptionist', 'admin', 'nazim', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.user_institution_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT profile.institution_id
  FROM public.profiles profile
  WHERE profile.id = auth.uid()
    AND profile.is_active IS TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.my_teacher_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT teacher.id
  FROM public.teachers teacher
  JOIN public.profiles profile ON profile.id = teacher.profile_id
  WHERE teacher.profile_id = auth.uid()
    AND profile.is_active IS TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.my_student_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT student.id
  FROM public.students student
  JOIN public.profiles profile ON profile.id = student.profile_id
  WHERE student.profile_id = auth.uid()
    AND profile.is_active IS TRUE
  LIMIT 1;
$$;

-- Profile policies call these helpers; the owner must bypass profiles RLS.
ALTER FUNCTION public.auth_role() OWNER TO postgres;
ALTER FUNCTION public.is_admin() OWNER TO postgres;
ALTER FUNCTION public.is_super_admin() OWNER TO postgres;
ALTER FUNCTION public.is_accountant() OWNER TO postgres;
ALTER FUNCTION public.is_receptionist() OWNER TO postgres;
ALTER FUNCTION public.user_institution_id() OWNER TO postgres;
ALTER FUNCTION public.my_teacher_id() OWNER TO postgres;
ALTER FUNCTION public.my_student_id() OWNER TO postgres;

REVOKE ALL ON FUNCTION public.auth_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_accountant() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_receptionist() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_institution_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.my_teacher_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.my_student_id() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.auth_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_accountant() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_receptionist() TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_institution_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_teacher_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_student_id() TO authenticated;

DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "super_admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete" ON public.profiles;

CREATE POLICY "profiles_select_authorized"
  ON public.profiles
  FOR SELECT
  USING (
    id = auth.uid()
    OR public.is_super_admin()
    OR (
      public.is_admin()
      AND institution_id = public.user_institution_id()
    )
  );

CREATE POLICY "profiles_super_admin_all"
  ON public.profiles
  FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "profiles_insert_authorized"
  ON public.profiles
  FOR INSERT
  WITH CHECK (
    public.is_super_admin()
    OR (
      public.is_admin()
      AND institution_id = public.user_institution_id()
      AND role NOT IN ('super_admin', 'admin', 'nazim')
    )
  );

CREATE POLICY "profiles_update_authorized"
  ON public.profiles
  FOR UPDATE
  USING (
    id = auth.uid()
    OR public.is_super_admin()
    OR (
      public.is_admin()
      AND institution_id = public.user_institution_id()
    )
  )
  WITH CHECK (
    id = auth.uid()
    OR public.is_super_admin()
    OR (
      public.is_admin()
      AND institution_id = public.user_institution_id()
    )
  );

CREATE POLICY "profiles_delete_authorized"
  ON public.profiles
  FOR DELETE
  USING (
    public.is_super_admin()
    OR (
      public.is_admin()
      AND institution_id = public.user_institution_id()
      AND role NOT IN ('super_admin', 'admin', 'nazim')
    )
  );

CREATE OR REPLACE FUNCTION public.prevent_unauthorized_profile_privilege_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  actor_role text;
  actor_institution_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT profile.role, profile.institution_id
  INTO actor_role, actor_institution_id
  FROM public.profiles profile
  WHERE profile.id = auth.uid()
    AND profile.is_active IS TRUE;

  IF NEW.id = auth.uid()
    AND (
      NEW.role IS DISTINCT FROM OLD.role
      OR NEW.institution_id IS DISTINCT FROM OLD.institution_id
      OR NEW.is_active IS DISTINCT FROM OLD.is_active
    )
  THEN
    RAISE EXCEPTION 'Users cannot change their own role, institution, or account status.';
  END IF;

  IF NEW.institution_id IS DISTINCT FROM OLD.institution_id
    AND actor_role IS DISTINCT FROM 'super_admin'
  THEN
    RAISE EXCEPTION 'Only a Super Admin can change an account institution.';
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
    AND actor_role IS DISTINCT FROM 'super_admin'
    AND NOT (
      actor_role IN ('admin', 'nazim')
      AND OLD.id <> auth.uid()
      AND OLD.institution_id = actor_institution_id
      AND NEW.institution_id = actor_institution_id
      AND NEW.role NOT IN ('super_admin', 'admin', 'nazim')
    )
  THEN
    RAISE EXCEPTION 'You are not authorized to change this account role.';
  END IF;

  IF NEW.is_active IS DISTINCT FROM OLD.is_active
    AND actor_role IS DISTINCT FROM 'super_admin'
    AND NOT (
      actor_role IN ('admin', 'nazim')
      AND OLD.id <> auth.uid()
      AND OLD.institution_id = actor_institution_id
      AND NEW.institution_id = actor_institution_id
    )
  THEN
    RAISE EXCEPTION 'You are not authorized to change this account status.';
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.prevent_unauthorized_profile_privilege_changes()
  OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_unauthorized_profile_privilege_changes() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_prevent_unauthorized_profile_privilege_changes
  ON public.profiles;
CREATE TRIGGER trg_prevent_unauthorized_profile_privilege_changes
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_unauthorized_profile_privilege_changes();

DO $$
BEGIN
  IF (
    SELECT count(*)
    FROM public.profiles
    WHERE role = 'super_admin'
  ) > 1 THEN
    RAISE EXCEPTION 'Multiple Super Admin profiles exist; review them before applying this migration.';
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_single_super_admin
  ON public.profiles(role)
  WHERE role = 'super_admin';
