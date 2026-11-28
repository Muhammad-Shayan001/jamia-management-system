import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  getRoleHomePath,
  isPortalRoute,
  isSafeRoleRedirect,
  isUserRole,
  roleCanAccessPath,
} from './lib/auth/role-routing'
import { isInvalidAuthSessionError } from './lib/auth/session-errors'

const LOCALES = ['en', 'ur'] as const
type Locale = (typeof LOCALES)[number]

const DEFAULT_LOCALE: Locale = 'en'
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/signup',
  '/reset-password',
  '/update-password',
  '/forgot-password',
  '/about',
  '/admissions',
  '/contact',
  '/pending-access',
]

function getLocale(request: NextRequest): Locale {
  const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value
  if (cookieLocale && LOCALES.includes(cookieLocale as Locale)) {
    return cookieLocale as Locale
  }

  const acceptLang = request.headers.get('accept-language') ?? ''
  if (acceptLang.toLowerCase().includes('ur')) return 'ur'

  return DEFAULT_LOCALE
}

function pathnameHasLocale(pathname: string): boolean {
  return LOCALES.some(
    (locale) =>
      pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  )
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  if (!pathnameHasLocale(pathname)) {
    const locale = getLocale(request)
    const localizedPath = `/${locale}${pathname === '/' ? '' : pathname}`
    return NextResponse.redirect(new URL(localizedPath, request.url))
  }

  const locale = pathname.split('/')[1] as Locale
  const pathAfterLocale = `/${pathname.split('/').slice(2).join('/')}`.replace(/\/$/, '') || '/'
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathAfterLocale === path || pathAfterLocale.startsWith(`${path}/`)
  )

  const response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set({ name, value, ...options })
            response.cookies.set({ name, value, ...options })
          })
        },
      },
    }
  )

  const withAuthCookies = (target: NextResponse) => {
    response.cookies.getAll().forEach((cookie) => target.cookies.set(cookie))
    return target
  }
  const redirectTo = (path: string) =>
    withAuthCookies(
      NextResponse.redirect(
        new URL(path, request.url),
        request.method === 'POST' ? 303 : 307
      )
    )

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) {
    const authErrorDetails = {
      name: userError.name,
      code: userError.code,
      status: userError.status,
      message: userError.message,
    }

    if (isInvalidAuthSessionError(userError)) {
      console.warn('Discarding an invalid or expired auth session.', authErrorDetails)
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) {
        console.error('Failed to clear the invalid auth session.', {
          name: signOutError.name,
          code: signOutError.code,
          status: signOutError.status,
          message: signOutError.message,
        })
      }

      if (isPublic) return withAuthCookies(response)
      const loginUrl = new URL(`/${locale}/login`, request.url)
      loginUrl.searchParams.set('redirectTo', pathname)
      return redirectTo(loginUrl.toString())
    }

    console.error('Unable to verify the authenticated session.', authErrorDetails)
    return withAuthCookies(
      NextResponse.json(
        { error: 'Authentication service is temporarily unavailable.' },
        { status: 503 }
      )
    )
  }

  if (!user) {
    if (isPublic) return response
    const loginUrl = new URL(`/${locale}/login`, request.url)
    loginUrl.searchParams.set('redirectTo', pathname)
    return redirectTo(loginUrl.toString())
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    console.error('Unable to verify the account role.', {
      code: profileError.code,
      message: profileError.message,
      details: profileError.details,
      hint: profileError.hint,
    })
    return withAuthCookies(
      NextResponse.json({ error: 'Account authorization is temporarily unavailable.' }, { status: 503 })
    )
  }

  if (
    !profile ||
    profile.is_active !== true ||
    !isUserRole(profile.role) ||
    getRoleHomePath(profile.role, locale).endsWith('/pending-access')
  ) {
    if (pathAfterLocale === '/pending-access') return response
    return redirectTo(`/${locale}/pending-access`)
  }

  const role = profile.role
  const homePath = getRoleHomePath(role, locale)

  if (pathAfterLocale === '/pending-access') {
    return redirectTo(homePath)
  }

  if (pathAfterLocale === '/login' || pathAfterLocale === '/') {
    const requestedPath = request.nextUrl.searchParams.get('redirectTo')
    if (requestedPath && isSafeRoleRedirect(role, locale, requestedPath)) {
      return redirectTo(requestedPath)
    }
    return redirectTo(homePath)
  }

  if (
    isPortalRoute(pathAfterLocale) &&
    !roleCanAccessPath(role, pathAfterLocale)
  ) {
    return redirectTo(homePath)
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
