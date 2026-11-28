import type { UserRole } from '../supabase/types'

export const ROLE_PORTALS: Partial<Record<UserRole, string>> = {
  super_admin: '/super-admin',
  admin: '/admin',
  nazim: '/admin',
  teacher: '/teacher',
  student: '/student',
  accountant: '/accountant',
  receptionist: '/receptionist',
}

const ROLE_ACCESS: Record<UserRole, readonly string[]> = {
  super_admin: ['/super-admin', '/admin', '/teacher', '/student', '/accountant', '/receptionist'],
  admin: ['/admin', '/accountant', '/receptionist'],
  nazim: ['/admin', '/accountant', '/receptionist'],
  teacher: ['/teacher'],
  student: ['/student'],
  parent: [],
  accountant: ['/accountant'],
  receptionist: ['/receptionist'],
}

const USER_ROLES = new Set<UserRole>([
  'super_admin',
  'admin',
  'nazim',
  'teacher',
  'student',
  'parent',
  'accountant',
  'receptionist',
])

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && USER_ROLES.has(value as UserRole)
}

export function getRoleHomePath(role: UserRole, locale: string): string {
  const portal = ROLE_PORTALS[role]
  if (!portal) return `/${locale}/pending-access`
  return portal === '/super-admin'
    ? `/${locale}${portal}`
    : `/${locale}${portal}/dashboard`
}

export function isPortalRoute(path: string): boolean {
  return Object.values(ROLE_PORTALS).some(
    (portal) => portal && (path === portal || path.startsWith(`${portal}/`))
  )
}

export function getSafeAuthCallbackPath(value: string): string | null {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return null
  }

  try {
    const url = new URL(value, 'https://jamia.invalid')
    if (
      url.origin !== 'https://jamia.invalid' ||
      !/^\/(en|ur)(\/|$)/.test(url.pathname) ||
      /%2f|%5c/i.test(url.pathname)
    ) {
      return null
    }

    return `${url.pathname}${url.search}`
  } catch {
    return null
  }
}

export function roleCanAccessPath(role: UserRole, path: string): boolean {
  return ROLE_ACCESS[role].some(
    (portal) => path === portal || path.startsWith(`${portal}/`)
  )
}

export function isSafeRoleRedirect(
  role: UserRole,
  locale: string,
  value: string
): boolean {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return false
  }

  let url: URL
  try {
    url = new URL(value, 'https://jamia.invalid')
  } catch {
    return false
  }

  if (url.origin !== 'https://jamia.invalid') return false
  if (/%2f|%5c/i.test(url.pathname)) return false

  const localePrefix = `/${locale}`
  if (url.pathname !== localePrefix && !url.pathname.startsWith(`${localePrefix}/`)) {
    return false
  }

  const path = url.pathname.slice(localePrefix.length) || '/'
  return roleCanAccessPath(role, path)
}
