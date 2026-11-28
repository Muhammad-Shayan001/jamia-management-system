import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import AdminAdmissionsClient from './AdminAdmissionsClient'

export default async function AdminAdmissionsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()

  const { data: user } = await supabase.auth.getUser()
  if (!user.user) redirect(`/${lang}/login`)

  const adminClient = createAdminClient()

  const { data: profile } = await (adminClient
    .from('profiles')
    .select('institution_id')
    .eq('id', user.user.id)
    .single()) as any

  const institutionId = profile?.institution_id || ''

  const { data: admissions } = await (adminClient
    .from('admissions') as any)
    .select('*')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Admission Applications</h2>
        <p className="text-muted-foreground text-sm">Review and process student admission requests.</p>
      </div>

      <AdminAdmissionsClient initialData={admissions || []} lang={lang} />
    </div>
  )
}
