import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import TeachersClient from './TeachersClient'

export default async function TeachersPage({ params }: { params: Promise<{ lang: string }> }) {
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

  // Fetch teachers for this institution
  const { data: teachers } = await (adminClient
    .from('teachers') as any)
    .select('*')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Teacher Management</h2>
        <p className="text-muted-foreground text-sm">Add and manage teaching staff (Asatiza) for your Jamia.</p>
      </div>
      <TeachersClient initialData={teachers || []} lang={lang} />
    </div>
  )
}
