-- Limit campus management to institution administrators and Super Admins.
DROP POLICY IF EXISTS "campuses_super_admin_all" ON campuses;
DROP POLICY IF EXISTS "campuses_view_own" ON campuses;

CREATE POLICY "campuses_select_own_institution"
  ON campuses
  FOR SELECT
  USING (
    institution_id = public.user_institution_id()
    OR EXISTS (
      SELECT 1
      FROM profiles
      WHERE id = auth.uid()
        AND role = 'super_admin'
    )
  );

CREATE POLICY "campuses_manage_authorized"
  ON campuses
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM profiles
      WHERE id = auth.uid()
        AND (
          role = 'super_admin'
          OR (
            is_active IS TRUE
            AND role IN ('admin', 'nazim')
            AND institution_id = campuses.institution_id
          )
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM profiles
      WHERE id = auth.uid()
        AND (
          role = 'super_admin'
          OR (
            is_active IS TRUE
            AND role IN ('admin', 'nazim')
            AND institution_id = campuses.institution_id
          )
        )
    )
  );
