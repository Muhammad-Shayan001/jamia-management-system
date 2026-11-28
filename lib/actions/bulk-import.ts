'use server'

import { randomUUID } from 'node:crypto'
import {
  createInvitedAccount,
  requireInstitutionAdmin,
  requireInstitutionClass,
} from '@/lib/accounts/managed-account-invitations'
import type { InstitutionAdminContext } from '@/lib/accounts/managed-account-invitations'

export interface BulkStudentRow {
  fullNameEn: string
  fullNameUr?: string
  fatherNameEn: string
  email: string
  phone?: string
  classId?: string
}

export interface BulkTeacherRow {
  fullNameEn: string
  fullNameUr?: string
  email: string
  phone?: string
}

export interface BulkImportResult {
  success: number
  failed: number
  errors: { row: number; email: string; error: string }[]
}

const MAX_IMPORT_ROWS = 500

function requiredValue(value: unknown, label: string, maxLength = 200): string {
  if (typeof value !== 'string') {
    throw new Error(`${label} is required.`)
  }
  const normalized = value.trim()
  if (!normalized || normalized.length > maxLength) {
    throw new Error(`${label} must be between 1 and ${maxLength} characters.`)
  }
  return normalized
}

function optionalValue(value: unknown, label: string, maxLength = 200): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new Error(`${label} must be at most ${maxLength} characters.`)
  }
  return value.trim() || null
}

function normalizeEmail(value: unknown): string {
  const email = requiredValue(value, 'Email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.')
  }
  return email
}

function rowFailure(row: number, email: unknown, error: unknown) {
  return {
    row,
    email: typeof email === 'string' && email.trim() ? email.trim() : 'unknown',
    error: error instanceof Error ? error.message : 'Account creation failed.',
  }
}

function invalidBatchResult(rows: unknown, error: string): BulkImportResult {
  const count = Array.isArray(rows) ? rows.length : 1
  return {
    success: 0,
    failed: count,
    errors: [{ row: 0, email: '—', error }],
  }
}

export async function bulkImportStudents(
  rows: BulkStudentRow[],
  lang = 'en'
): Promise<BulkImportResult> {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_IMPORT_ROWS) {
    return invalidBatchResult(rows, `Upload between 1 and ${MAX_IMPORT_ROWS} student rows.`)
  }

  let context: InstitutionAdminContext
  try {
    context = await requireInstitutionAdmin()
  } catch (error) {
    return invalidBatchResult(rows, error instanceof Error ? error.message : 'Permission verification failed.')
  }

  const result: BulkImportResult = { success: 0, failed: 0, errors: [] }

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index]
    try {
      const email = normalizeEmail(row?.email)
      const fullNameEn = requiredValue(row?.fullNameEn, 'English name')
      const fullNameUr = optionalValue(row?.fullNameUr, 'Urdu name') || fullNameEn
      const fatherNameEn = requiredValue(row?.fatherNameEn, 'Father name')
      const phone = optionalValue(row?.phone, 'Guardian phone', 40)
      const classId = optionalValue(row?.classId, 'Class ID', 100)

      if (classId) {
        await requireInstitutionClass(context, classId)
      }

      const admissionNumber = `STU-${randomUUID().slice(0, 8)}`
      await createInvitedAccount({
        context,
        role: 'student',
        email,
        fullName: fullNameEn,
        fullNameUr,
        locale: lang === 'ur' ? 'ur' : 'en',
        createEntity: async (userId) => {
          const { data, error } = await context.adminClient.from('students').insert({
            profile_id: userId,
            institution_id: context.institutionId,
            admission_number: admissionNumber,
            name_en: fullNameEn,
            name_ur: fullNameUr,
            father_name_en: fatherNameEn,
            guardian_phone: phone,
            guardian_email: email,
            class_id: classId,
            is_active: true,
          }).select('*').single()

          if (error || !data) {
            throw new Error(`Unable to create the student record: ${error?.message || 'no record returned'}`)
          }

          return data
        },
        cleanupEntity: async (userId) => {
          const { error: cleanupError } = await context.adminClient
            .from('students')
            .delete()
            .eq('profile_id', userId)
          if (cleanupError) throw new Error(cleanupError.message)
        },
      })

      result.success++
    } catch (error) {
      result.failed++
      result.errors.push(rowFailure(index + 1, row?.email, error))
    }
  }

  return result
}

export async function bulkImportTeachers(
  rows: BulkTeacherRow[],
  lang = 'en'
): Promise<BulkImportResult> {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_IMPORT_ROWS) {
    return invalidBatchResult(rows, `Upload between 1 and ${MAX_IMPORT_ROWS} teacher rows.`)
  }

  let context: InstitutionAdminContext
  try {
    context = await requireInstitutionAdmin()
  } catch (error) {
    return invalidBatchResult(rows, error instanceof Error ? error.message : 'Permission verification failed.')
  }

  const result: BulkImportResult = { success: 0, failed: 0, errors: [] }

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index]
    try {
      const email = normalizeEmail(row?.email)
      const fullNameEn = requiredValue(row?.fullNameEn, 'English name')
      const fullNameUr = optionalValue(row?.fullNameUr, 'Urdu name')
      const phone = optionalValue(row?.phone, 'Phone', 40)
      const employeeNumber = `TCH-${randomUUID().slice(0, 8)}`

      await createInvitedAccount({
        context,
        role: 'teacher',
        email,
        fullName: fullNameEn,
        fullNameUr,
        phone,
        locale: lang === 'ur' ? 'ur' : 'en',
        createEntity: async (userId) => {
          const { data, error } = await context.adminClient.from('teachers').insert({
            profile_id: userId,
            institution_id: context.institutionId,
            employee_number: employeeNumber,
            name_en: fullNameEn,
            name_ur: fullNameUr,
            is_active: true,
          }).select('*').single()

          if (error || !data) {
            throw new Error(`Unable to create the teacher record: ${error?.message || 'no record returned'}`)
          }

          return data
        },
        cleanupEntity: async (userId) => {
          const { error: cleanupError } = await context.adminClient
            .from('teachers')
            .delete()
            .eq('profile_id', userId)
          if (cleanupError) throw new Error(cleanupError.message)
        },
      })

      result.success++
    } catch (error) {
      result.failed++
      result.errors.push(rowFailure(index + 1, row?.email, error))
    }
  }

  return result
}
