import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import AdminTimetableManager from '../../admin/lms/timetable/AdminTimetableManager'

export default async function TeacherTimetablePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${lang}/login`)

  const adminClient = createAdminClient()

  // Find teacher record
  const { data: teacher } = await adminClient
    .from('teachers')
    .select('id, institution_id')
    .eq('profile_id', user.id)
    .single() as any

  const institutionId = teacher?.institution_id || ''
  const teacherId = teacher?.id || ''

  const [classesRes, subjectsRes, teachersRes, timetableRes] = await Promise.all([
    institutionId ? adminClient.from('classes').select('*').eq('institution_id', institutionId) : adminClient.from('classes').select('*').limit(10),
    institutionId ? adminClient.from('subjects').select('*').eq('institution_id', institutionId) : adminClient.from('subjects').select('*').limit(20),
    institutionId ? adminClient.from('teachers').select('*').eq('institution_id', institutionId) : adminClient.from('teachers').select('*').limit(20),
    teacherId ? adminClient.from('timetable').select('*').eq('teacher_id', teacherId) : adminClient.from('timetable').select('*').limit(20),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Teaching Timetable</h2>
        <p className="text-muted-foreground text-sm">View your scheduled periods and lectures across classes.</p>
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
