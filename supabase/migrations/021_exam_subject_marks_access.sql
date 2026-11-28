-- Limit exam scheduling and mark access to institution admins, assigned
-- teachers, and students with published examinations.

ALTER TABLE public.exam_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exam_subjects_tenant" ON public.exam_subjects;
DROP POLICY IF EXISTS "exam_subjects_read_authorized" ON public.exam_subjects;
DROP POLICY IF EXISTS "exam_subjects_admin_write" ON public.exam_subjects;

CREATE POLICY "exam_subjects_read_authorized"
ON public.exam_subjects
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.exams e
    WHERE e.id = exam_subjects.exam_id
      AND (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid()
            AND p.role = 'super_admin'
        )
        OR (
          e.institution_id = public.user_institution_id()
          AND (
            EXISTS (
              SELECT 1
              FROM public.profiles p
              WHERE p.id = auth.uid()
                AND p.role IN ('admin', 'nazim')
            )
            OR EXISTS (
              SELECT 1
              FROM public.teachers t
              JOIN public.class_teacher_assignments cta
                ON cta.teacher_id = t.id
              WHERE t.profile_id = auth.uid()
                AND t.institution_id = e.institution_id
                AND cta.class_id = exam_subjects.class_id
                AND cta.subject_id = exam_subjects.subject_id
            )
            OR (
              e.is_published = true
              AND EXISTS (
                SELECT 1
                FROM public.students s
                WHERE s.profile_id = auth.uid()
                  AND s.institution_id = e.institution_id
                  AND s.class_id = exam_subjects.class_id
              )
            )
          )
        )
      )
  )
);

CREATE POLICY "exam_subjects_admin_write"
ON public.exam_subjects
FOR ALL
USING (
  EXISTS (
    SELECT 1
    FROM public.exams e
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE e.id = exam_subjects.exam_id
      AND (
        p.role = 'super_admin'
        OR (
          p.role IN ('admin', 'nazim')
          AND p.institution_id = e.institution_id
        )
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.exams e
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE e.id = exam_subjects.exam_id
      AND (
        p.role = 'super_admin'
        OR (
          p.role IN ('admin', 'nazim')
          AND p.institution_id = e.institution_id
        )
      )
  )
);

DROP POLICY IF EXISTS "marks_tenant" ON public.marks;
DROP POLICY IF EXISTS "marks_read_authorized" ON public.marks;
DROP POLICY IF EXISTS "marks_teacher_write" ON public.marks;
DROP POLICY IF EXISTS "marks_admin_delete" ON public.marks;

CREATE POLICY "marks_read_authorized"
ON public.marks
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.exam_subjects es
    JOIN public.exams e ON e.id = es.exam_id
    JOIN public.students s ON s.id = marks.student_id
    WHERE es.id = marks.exam_subject_id
      AND s.institution_id = e.institution_id
      AND (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid()
            AND (
              p.role = 'super_admin'
              OR (
                p.role IN ('admin', 'nazim')
                AND p.institution_id = e.institution_id
              )
            )
        )
        OR EXISTS (
          SELECT 1
          FROM public.teachers t
          JOIN public.class_teacher_assignments cta
            ON cta.teacher_id = t.id
          WHERE t.profile_id = auth.uid()
            AND t.institution_id = e.institution_id
            AND cta.class_id = es.class_id
            AND cta.subject_id = es.subject_id
        )
        OR (
          e.is_published = true
          AND s.profile_id = auth.uid()
        )
      )
  )
);

CREATE POLICY "marks_teacher_write"
ON public.marks
FOR INSERT
WITH CHECK (
  entered_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.exam_subjects es
    JOIN public.exams e ON e.id = es.exam_id
    JOIN public.students s ON s.id = marks.student_id
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE es.id = marks.exam_subject_id
      AND s.institution_id = e.institution_id
      AND s.class_id = es.class_id
      AND (
        p.role = 'super_admin'
        OR (
          p.role IN ('admin', 'nazim')
          AND p.institution_id = e.institution_id
        )
        OR EXISTS (
          SELECT 1
          FROM public.teachers t
          JOIN public.class_teacher_assignments cta
            ON cta.teacher_id = t.id
          WHERE t.profile_id = auth.uid()
            AND t.institution_id = e.institution_id
            AND cta.class_id = es.class_id
            AND cta.subject_id = es.subject_id
        )
      )
  )
);

CREATE POLICY "marks_teacher_update"
ON public.marks
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.exam_subjects es
    JOIN public.exams e ON e.id = es.exam_id
    JOIN public.students s ON s.id = marks.student_id
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE es.id = marks.exam_subject_id
      AND s.institution_id = e.institution_id
      AND s.class_id = es.class_id
      AND (
        p.role = 'super_admin'
        OR (
          p.role IN ('admin', 'nazim')
          AND p.institution_id = e.institution_id
        )
        OR (
          marks.entered_by = auth.uid()
          AND EXISTS (
            SELECT 1
            FROM public.teachers t
            JOIN public.class_teacher_assignments cta
              ON cta.teacher_id = t.id
            WHERE t.profile_id = auth.uid()
              AND t.institution_id = e.institution_id
              AND cta.class_id = es.class_id
              AND cta.subject_id = es.subject_id
          )
        )
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.exam_subjects es
    JOIN public.exams e ON e.id = es.exam_id
    JOIN public.students s ON s.id = marks.student_id
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE es.id = marks.exam_subject_id
      AND s.institution_id = e.institution_id
      AND s.class_id = es.class_id
      AND (
        p.role = 'super_admin'
        OR (
          p.role IN ('admin', 'nazim')
          AND p.institution_id = e.institution_id
        )
        OR (
          marks.entered_by = auth.uid()
          AND EXISTS (
            SELECT 1
            FROM public.teachers t
            JOIN public.class_teacher_assignments cta
              ON cta.teacher_id = t.id
            WHERE t.profile_id = auth.uid()
              AND t.institution_id = e.institution_id
              AND cta.class_id = es.class_id
              AND cta.subject_id = es.subject_id
          )
        )
      )
  )
);

CREATE POLICY "marks_admin_delete"
ON public.marks
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.exam_subjects es
    JOIN public.exams e ON e.id = es.exam_id
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE es.id = marks.exam_subject_id
      AND (
        p.role = 'super_admin'
        OR (
          p.role IN ('admin', 'nazim')
          AND p.institution_id = e.institution_id
        )
      )
  )
);
