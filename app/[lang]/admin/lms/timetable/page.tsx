import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import AdminTimetableManager from './AdminTimetableManager'

export default async function AdminTimetablePage({ params }: { params: Promise<{ lang: string }> }) {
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

  // Fetch all required data for timetable
  const [classesRes, subjectsRes, teachersRes, timetableRes] = await Promise.all([
    adminClient.from('classes').select('*').eq('institution_id', institutionId).order('level'),
    adminClient.from('subjects').select('*').eq('institution_id', institutionId),
    adminClient.from('teachers').select('*').eq('institution_id', institutionId),
    adminClient.from('timetable').select('*').eq('institution_id', institutionId)
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dynamic Timetable System</h2>
        <p className="text-muted-foreground text-sm">Schedule Kutub (Subjects) and Asatiza (Teachers) across Darajas.</p>
      </div>
      <AdminTimetableManager 
        classes={classesRes.data || []}
        subjects={subjectsRes.data || []}
        teachers={teachersRes.data || []}
        initialTimetable={timetableRes.data || []}
        institutionId={institutionId}
        lang={lang} 
      />
    </div>
  )
}
