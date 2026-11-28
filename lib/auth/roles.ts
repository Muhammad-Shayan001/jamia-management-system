import { createClient } from '../supabase/server'
import { redirect } from 'next/navigation'
import { getRoleHomePath, isUserRole } from './role-routing'
import type { UserRole } from '../supabase/types'

interface Profile {
  role: UserRole
  is_active: boolean | null
}

export async function requireAuth() {
  const supabase = await createClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) redirect('/en/login')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user!.id)
    .maybeSingle()

  if (profileError) throw profileError

  if (!profile || !isUserRole(profile.role) || profile.is_active !== true) {
    redirect('/en/pending-access')
  }

  const typedProfile: Profile = { role: profile.role, is_active: profile.is_active }

  return { user, profile: typedProfile, role: profile.role, supabase }
}

export async function requireRole(allowedRoles: UserRole[]) {
  const authContext = await requireAuth()
  if (!allowedRoles.includes(authContext.role)) {
    redirect(getRoleHomePath(authContext.role, 'en'))
  }
  return authContext
}
