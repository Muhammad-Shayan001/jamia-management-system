import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { PortalShell } from '@/components/ui/PortalShell'
import { getRoleHomePath, isUserRole } from '@/lib/auth/role-routing'

export default async function SuperAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError

  if (!user) {
    redirect(`/${lang}/login`)
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) throw profileError

  if (
    !profile ||
    profile.is_active !== true ||
    !isUserRole(profile.role) ||
    profile.role !== 'super_admin'
  ) {
    if (profile && isUserRole(profile.role)) {
      redirect(getRoleHomePath(profile.role, lang))
    }
    redirect(`/${lang}/pending-access`)
  }

  return (
    <PortalShell lang={lang} portalType="super_admin">
      {children}
    </PortalShell>
  )
}

