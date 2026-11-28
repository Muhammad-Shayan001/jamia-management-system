import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import AdminTimetableManager from '../../admin/lms/timetable/AdminTimetableManager'

export default async function StudentTimetablePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${lang}/login`)

  const adminClient = createAdminClient()

  // Find student's class
  const { data: student } = await adminClient
    .from('students')
    .select('class_id, institution_id')
    .eq('profile_id', user.id)
    .single() as any

  const institutionId = student?.institution_id || ''
  const classId = student?.class_id || ''

  const [classesRes, subjectsRes, teachersRes, timetableRes] = await Promise.all([
    classId ? adminClient.from('classes').select('*').eq('id', classId) : adminClient.from('classes').select('*').limit(5),
    institutionId ? adminClient.from('subjects').select('*').eq('institution_id', institutionId) : adminClient.from('subjects').select('*').limit(20),
    institutionId ? adminClient.from('teachers').select('*').eq('institution_id', institutionId) : adminClient.from('teachers').select('*').limit(20),
    classId ? adminClient.from('timetable').select('*').eq('class_id', classId) : adminClient.from('timetable').select('*').limit(20),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Class Timetable</h2>
        <p className="text-muted-foreground text-sm">View your weekly class schedule and lecture timings.</p>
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
