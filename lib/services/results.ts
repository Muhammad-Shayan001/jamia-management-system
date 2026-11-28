/**
 * Results Calculation Service
 * Automatically calculates student results from exam marks
 */

import { createAdminClient } from '@/lib/supabase/admin'

type ExamResult = {
  student_id: string
  exam_id: string
  class_id: string
  total_marks_obtained: number
  total_marks_max: number
  grade: string
  is_pass: boolean
}

export async function calculateResultsForExam(examId: string) {
  const supabase = createAdminClient()

  // Get exam details for institution_id
  const { data: exam } = await (supabase
    .from('exams') as any)
    .select('id, institution_id')
    .eq('id', examId)
    .single()

  const institutionId = exam?.institution_id || null

  // Get all exam subjects for this exam
  const { data: rawExamSubjects, error: examSubjectsError } = await (supabase
    .from('exam_subjects') as any)
    .select(`
      id,
      total_marks,
      passing_marks,
      class_id,
      exam_id
    `)
    .eq('exam_id', examId)

  if (examSubjectsError || !rawExamSubjects) {
    throw new Error('Failed to fetch exam subjects')
  }

  const examSubjects: any[] = rawExamSubjects

  // Get all marks for these exam subjects
  const examSubjectIds = examSubjects.map((es: any) => es.id)
  const { data: rawMarks, error: marksError } = await (supabase
    .from('marks') as any)
    .select('*')
    .in('exam_subject_id', examSubjectIds)

  if (marksError) {
    throw new Error('Failed to fetch marks')
  }

  const marks: any[] = rawMarks || []

  // Group marks by student
  const studentMarks = new Map<string, any[]>()
  marks.forEach((mark: any) => {
    if (!studentMarks.has(mark.student_id)) {
      studentMarks.set(mark.student_id, [])
    }
    studentMarks.get(mark.student_id)?.push(mark)
  })

  // Calculate results for each student
  const results: ExamResult[] = []

  for (const [studentId, studentMarksList] of studentMarks.entries()) {
    let totalObtained = 0
    let totalMax = 0
    let allPass = true

    for (const mark of studentMarksList) {
      const examSubject = examSubjects.find((es: any) => es.id === mark.exam_subject_id)
      if (!examSubject) continue

      const obtained = Number(mark.total_obtained || mark.written_obtained || 0)
      totalObtained += obtained
      totalMax += Number(examSubject.total_marks || 100)

      // Check if student passed this subject
      if (obtained < Number(examSubject.passing_marks || 40)) {
        allPass = false
      }
    }

    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0
    const grade = calculateGrade(percentage)

    // Get class_id from first exam subject
    const classId = examSubjects[0]?.class_id || ''

    results.push({
      student_id: studentId,
      exam_id: examId,
      class_id: classId,
      total_marks_obtained: totalObtained,
      total_marks_max: totalMax,
      grade,
      is_pass: allPass && percentage >= 40, // Overall passing is 40%
    })
  }

  // Upsert results
  const { error: resultsError } = await (supabase.from('results') as any).upsert(
    results.map((r) => ({
      ...r,
      institution_id: institutionId,
    })),
    { onConflict: 'student_id,exam_id' }
  )

  if (resultsError) {
    throw new Error('Failed to save results: ' + resultsError.message)
  }

  // Calculate positions
  await calculatePositions(examId, results)

  return results
}

function calculateGrade(percentage: number): string {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B+'
  if (percentage >= 60) return 'B'
  if (percentage >= 50) return 'C'
  if (percentage >= 40) return 'D'
  return 'F'
}

async function calculatePositions(examId: string, results: ExamResult[]) {
  const supabase = createAdminClient()

  // Sort by total marks obtained (descending)
  const sortedResults = [...results].sort((a, b) => b.total_marks_obtained - a.total_marks_obtained)

  // Assign positions
  const updates = sortedResults.map((result, index) => ({
    student_id: result.student_id,
    exam_id: result.exam_id,
    position: index + 1,
  }))

  // Update positions in database
  for (const update of updates) {
    await (supabase
      .from('results') as any)
      .update({ position: update.position })
      .eq('student_id', update.student_id)
      .eq('exam_id', update.exam_id)
  }
}

export async function publishResults(examId: string, publishedBy: string) {
  const supabase = createAdminClient()

  // Update exam as published
  const { error: examError } = await (supabase
    .from('exams') as any)
    .update({ is_published: true })
    .eq('id', examId)

  if (examError) {
    throw new Error('Failed to publish exam: ' + examError.message)
  }

  // Update all results for this exam
  const { error: resultsError } = await (supabase
    .from('results') as any)
    .update({
      published_at: new Date().toISOString(),
      published_by: publishedBy,
    })
    .eq('exam_id', examId)

  if (resultsError) {
    throw new Error('Failed to publish results: ' + resultsError.message)
  }

  return { success: true }
}

export async function getStudentResult(studentId: string, examId: string) {
  const supabase = createAdminClient()

  const { data: result, error } = await (supabase
    .from('results') as any)
    .select(`
      *,
      exam:exams(name_en, name_ur, exam_type, start_date),
      class:classes(name_en, name_ur),
      student:students(name_en, name_ur, admission_number, father_name_en)
    `)
    .eq('student_id', studentId)
    .eq('exam_id', examId)
    .single()

  if (error) {
    throw new Error('Failed to fetch student result')
  }

  return result
}
