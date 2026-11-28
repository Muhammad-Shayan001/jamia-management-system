'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import {
  createInvitedAccount,
  requireInstitutionAdmin,
  requireInstitutionClass,
} from '@/lib/accounts/managed-account-invitations'

type Locale = 'en' | 'ur'

function requiredText(value: unknown, label: string, maxLength = 200): string {
  if (typeof value !== 'string') {
    throw new Error(`${label} is required.`)
  }
  const normalized = value.trim()
  if (!normalized || normalized.length > maxLength) {
    throw new Error(`${label} must be between 1 and ${maxLength} characters.`)
  }
  return normalized
}

function optionalText(value: unknown, label: string, maxLength = 200): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new Error(`${label} must be at most ${maxLength} characters.`)
  }
  return value.trim() || null
}

function normalizedEmail(value: unknown): string {
  const email = requiredText(value, 'Email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.')
  }
  return email
}

function normalizedLocale(value: unknown): Locale {
  return value === 'ur' ? 'ur' : 'en'
}

export async function createTeacherAccount(input: {
  email: string
  nameEn: string
  nameUr?: string
  employeeNumber?: string
  specialization?: string
  lang?: string
}) {
  try {
    const email = normalizedEmail(input.email)
    const nameEn = requiredText(input.nameEn, 'English name')
    const nameUr = optionalText(input.nameUr, 'Urdu name')
    const employeeNumber =
      optionalText(input.employeeNumber, 'Employee number', 50) || `TCH-${randomUUID().slice(0, 8)}`
    const specialization = optionalText(input.specialization, 'Specialization', 120)
    const locale = normalizedLocale(input.lang)
    const context = await requireInstitutionAdmin()

    const { entity } = await createInvitedAccount({
      context,
      role: 'teacher',
      email,
      fullName: nameEn,
      fullNameUr: nameUr,
      locale,
      createEntity: async (userId) => {
        const { data, error } = await context.adminClient.from('teachers').insert({
          profile_id: userId,
          institution_id: context.institutionId,
          name_en: nameEn,
          name_ur: nameUr,
          employee_number: employeeNumber,
          specialization,
          is_active: true,
        }).select('*').single()

        if (error || !data) {
          throw new Error(`Unable to create the teacher record: ${error?.message || 'no record returned'}`)
        }

        return data
      },
      cleanupEntity: async (userId) => {
        const { error } = await context.adminClient.from('teachers').delete().eq('profile_id', userId)
        if (error) throw new Error(error.message)
      },
    })

    revalidatePath(`/${locale}/admin/lms/teachers`)
    return { success: true as const, teacher: entity }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Teacher account creation failed.'
    return { success: false as const, error: message }
  }
}

export async function createStudentAccount(input: {
  email: string
  nameEn: string
  nameUr?: string
  fatherNameEn: string
  admissionNumber?: string
  guardianPhone?: string
  guardianEmail?: string
  classId?: string
  lang?: string
}) {
  try {
    const email = normalizedEmail(input.email)
    const nameEn = requiredText(input.nameEn, 'English name')
    const nameUr = optionalText(input.nameUr, 'Urdu name') || nameEn
    const fatherNameEn = requiredText(input.fatherNameEn, 'Father name')
    const admissionNumber =
      optionalText(input.admissionNumber, 'Admission number', 50) || `STU-${randomUUID().slice(0, 8)}`
    const guardianPhone = optionalText(input.guardianPhone, 'Guardian phone', 40)
    const guardianEmail = input.guardianEmail
      ? normalizedEmail(input.guardianEmail)
      : email
    const classId = optionalText(input.classId, 'Class ID', 100)
    const locale = normalizedLocale(input.lang)
    const context = await requireInstitutionAdmin()

    if (classId) {
      await requireInstitutionClass(context, classId)
    }

    const { entity } = await createInvitedAccount({
      context,
      role: 'student',
      email,
      fullName: nameEn,
      fullNameUr: nameUr,
      locale,
      createEntity: async (userId) => {
        const { data, error } = await context.adminClient.from('students').insert({
          profile_id: userId,
          institution_id: context.institutionId,
          admission_number: admissionNumber,
          name_en: nameEn,
          name_ur: nameUr,
          father_name_en: fatherNameEn,
          guardian_phone: guardianPhone,
          guardian_email: guardianEmail,
          class_id: classId,
          is_active: true,
        }).select('*').single()

        if (error || !data) {
          throw new Error(`Unable to create the student record: ${error?.message || 'no record returned'}`)
        }

        return data
      },
      cleanupEntity: async (userId) => {
        const { error } = await context.adminClient.from('students').delete().eq('profile_id', userId)
        if (error) throw new Error(error.message)
      },
    })

    revalidatePath(`/${locale}/admin/lms/students`)
    return { success: true as const, student: entity }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Student account creation failed.'
    return { success: false as const, error: message }
  }
}

export async function assignStudentClass(input: {
  studentId: string
  classId: string
  lang?: string
}) {
  try {
    const studentId = requiredText(input.studentId, 'Student ID', 100)
    const classId = requiredText(input.classId, 'Class ID', 100)
    const locale = normalizedLocale(input.lang)
    const context = await requireInstitutionAdmin()
    await requireInstitutionClass(context, classId)

    const { data: student, error: studentError } = await context.adminClient
      .from('students')
      .select('id')
      .eq('id', studentId)
      .eq('institution_id', context.institutionId)
      .maybeSingle()

    if (studentError) {
      throw new Error(`Unable to verify the student record: ${studentError.message}`)
    }
    if (!student) {
      throw new Error('The student does not belong to your institution.')
    }

    const { error: updateError } = await context.adminClient
      .from('students')
      .update({ class_id: classId })
      .eq('id', studentId)
      .eq('institution_id', context.institutionId)

    if (updateError) {
      throw new Error(`Unable to assign the class: ${updateError.message}`)
    }

    revalidatePath(`/${locale}/admin/lms/students`)
    return { success: true as const }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Student class assignment failed.'
    return { success: false as const, error: message }
  }
}
