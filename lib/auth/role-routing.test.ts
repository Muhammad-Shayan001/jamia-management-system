import { describe, expect, it } from 'vitest'
import {
  getSafeAuthCallbackPath,
  getRoleHomePath,
  isPortalRoute,
  isSafeRoleRedirect,
  isUserRole,
  roleCanAccessPath,
} from './role-routing'

describe('role routing', () => {
  it('does not send a role without a configured portal to the student portal', () => {
    expect(getRoleHomePath('parent', 'en')).toBe('/en/pending-access')
  })

  it('rejects unknown database roles instead of assigning a fallback role', () => {
    expect(isUserRole('student')).toBe(true)
    expect(isUserRole('campus_admin')).toBe(false)
    expect(isUserRole(null)).toBe(false)
  })

  it('restricts portal paths to explicitly authorized roles', () => {
    expect(roleCanAccessPath('teacher', '/admin/students')).toBe(false)
    expect(roleCanAccessPath('admin', '/admin/students')).toBe(true)
    expect(isPortalRoute('/super-admin/audit-log')).toBe(true)
    expect(isPortalRoute('/public/about')).toBe(false)
  })

  it('accepts only same-origin redirects within the user role', () => {
    expect(isSafeRoleRedirect('admin', 'en', '/en/admin/students')).toBe(true)
    expect(isSafeRoleRedirect('admin', 'en', '/en/super-admin')).toBe(false)
    expect(isSafeRoleRedirect('admin', 'en', '//evil.example')).toBe(false)
    expect(isSafeRoleRedirect('admin', 'en', '/en/admin/%2F..%2Fsuper-admin')).toBe(false)
    expect(isSafeRoleRedirect('teacher', 'en', '/ur/teacher/dashboard')).toBe(false)
  })

  it('accepts only localized internal auth callback paths', () => {
    expect(getSafeAuthCallbackPath('/ur/update-password?source=email')).toBe(
      '/ur/update-password?source=email'
    )
    expect(getSafeAuthCallbackPath('https://evil.example')).toBeNull()
    expect(getSafeAuthCallbackPath('/en/admin/%2F..%2Fsuper-admin')).toBeNull()
  })
})
