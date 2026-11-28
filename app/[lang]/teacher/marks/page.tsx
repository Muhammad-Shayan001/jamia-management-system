import { createClient } from '@/lib/supabase/server'
import MarksEntryClient from './MarksEntryClient'
import { redirect } from 'next/navigation'

export default async function TeacherMarksPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const isRtl = lang === 'ur'
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/${lang}/login`)
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, institution_id')
    .eq('id', user.id)
    .single()

  if (profileError) throw profileError

  if (!profile || profile.role !== 'teacher' || !profile.institution_id) {
    redirect(`/${lang}/unauthorized`)
  }

  const { data: teacher, error: teacherError } = await supabase
    .from('teachers')
    .select('id')
    .eq('profile_id', user.id)
    .single()

  if (teacherError) throw teacherError

  if (!teacher) {
    redirect(`/${lang}/unauthorized`)
  }

  const { data: assignments, error: assignmentsError } = await supabase
    .from('class_teacher_assignments')
    .select('class_id, subject_id')
    .eq('teacher_id', teacher.id)

  if (assignmentsError) throw assignmentsError

  const assignedPairs = Array.from(
    new Map(
      (assignments ?? [])
        .filter(
          (assignment): assignment is { class_id: string; subject_id: string } =>
            Boolean(assignment.class_id && assignment.subject_id)
        )
        .map((assignment) => [
          `${assignment.class_id}:${assignment.subject_id}`,
          { class_id: assignment.class_id, subject_id: assignment.subject_id },
        ])
    ).values()
  )

  let examSubjects: Awaited<ReturnType<typeof loadAssignedExamSubjects>> = []

  if (assignedPairs.length > 0) {
    examSubjects = await loadAssignedExamSubjects(
      supabase,
      profile.institution_id,
      assignedPairs
    )
  }

  return (
    <MarksEntryClient
      examSubjects={examSubjects}
      isRtl={isRtl}
    />
  )
}

async function loadAssignedExamSubjects(
  supabase: Awaited<ReturnType<typeof createClient>>,
  institutionId: string,
  assignments: Array<{ class_id: string; subject_id: string }>
) {
  const { data: exams, error: examsError } = await supabase
    .from('exams')
    .select('id, name_en, exam_type, start_date')
    .eq('institution_id', institutionId)
    .eq('is_published', true)
    .order('start_date', { ascending: false })

  if (examsError) throw examsError
  if (!exams?.length) return []

  const examIds = exams.map((exam) => exam.id)
  const examQueries = await Promise.all(
    assignments.map(({ class_id, subject_id }) =>
      supabase
        .from('exam_subjects')
        .select('id, exam_id, class_id, subject_id, total_marks, passing_marks, written_marks, oral_marks, practical_marks')
        .eq('class_id', class_id)
        .eq('subject_id', subject_id)
        .in('exam_id', examIds)
    )
  )

  const examSubjectError = examQueries.find((result) => result.error)?.error
  if (examSubjectError) throw examSubjectError

  const rawExamSubjects = Array.from(
    new Map(
      examQueries.flatMap((result) => result.data ?? []).map((examSubject) => [
        examSubject.id,
        examSubject,
      ])
    ).values()
  )
  if (!rawExamSubjects.length) return []

  const classIds = Array.from(new Set(rawExamSubjects.map((row) => row.class_id)))
  const subjectIds = Array.from(new Set(rawExamSubjects.map((row) => row.subject_id)))
  const [{ data: classes, error: classesError }, { data: subjects, error: subjectsError }] =
    await Promise.all([
      supabase.from('classes').select('id, name_en').in('id', classIds),
      supabase.from('subjects').select('id, name_en, name_ur').in('id', subjectIds),
    ])

  if (classesError) throw classesError
  if (subjectsError) throw subjectsError

  const examsById = new Map(exams.map((exam) => [exam.id, exam]))
  const classesById = new Map((classes ?? []).map((classRow) => [classRow.id, classRow]))
  const subjectsById = new Map((subjects ?? []).map((subject) => [subject.id, subject]))

  return rawExamSubjects
    .map((examSubject) => {
      const exam = examsById.get(examSubject.exam_id)
      const classRow = classesById.get(examSubject.class_id)
      const subject = subjectsById.get(examSubject.subject_id)
      if (!exam || !classRow || !subject) return null

      return {
        ...examSubject,
        exam: { name_en: exam.name_en, exam_type: exam.exam_type },
        class: { name_en: classRow.name_en },
        subject: { name_en: subject.name_en, name_ur: subject.name_ur },
        written_marks: examSubject.written_marks ?? 0,
        oral_marks: examSubject.oral_marks ?? 0,
        practical_marks: examSubject.practical_marks ?? 0,
      }
    })
    .filter((examSubject) => examSubject !== null)
}
