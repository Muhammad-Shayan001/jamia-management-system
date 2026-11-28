import { createClient } from '@/lib/supabase/server'
import { getSafeAuthCallbackPath } from '@/lib/auth/role-routing'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const nextValue = searchParams.get('next') || '/en/update-password'
  const type = searchParams.get('type') // 'recovery' for password reset

  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL
  let base = origin
  if (configuredOrigin) {
    try {
      base = new URL(configuredOrigin).origin
    } catch {
      console.error('NEXT_PUBLIC_APP_URL is invalid; using the request origin.')
    }
  }
  const next = getSafeAuthCallbackPath(nextValue) || '/en/update-password'

  // Detect the locale from the `next` param or fall back to 'en'
  // The `next` param may look like '/ur/update-password' if the reset was
  // triggered from the Urdu locale. We honour that to keep the experience
  // consistent.
  const localeMatch = next.match(/^\/(en|ur)(\/|$)/)
  const locale = localeMatch ? localeMatch[1] : 'en'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const redirectPath =
        type === 'recovery' ? `/${locale}/update-password` : next
      return NextResponse.redirect(`${base}${redirectPath}`)
    }
    console.error('Auth code exchange error:', error)
    return NextResponse.redirect(
      `${base}/${locale}/forgot-password?error=link_expired`
    )
  }

  // No code — could be a hash-based token (handled entirely client-side by
  // Supabase JS). Just redirect to the update-password page and let the
  // client parse the hash.
  return NextResponse.redirect(`${base}${next}`)
}
