import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { AttendanceAnalytics } from './AttendanceAnalytics'

export default async function AdminAttendancePage({ params }: { params: Promise<{ lang: string }> }) {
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

  // Fetch student attendance
  const { data: studentAttendance } = await (adminClient
    .from('attendance') as any)
    .select(`
      *,
      students ( name_en, name_ur, admission_number ),
      classes ( name_en, name_ur )
    `)
    .eq('institution_id', institutionId)
    .order('date', { ascending: false })
    .limit(50)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dual Attendance Center</h2>
        <p className="text-muted-foreground text-sm">Monitor Kiosk Teacher Attendance & Classroom Student Attendance.</p>
      </div>

      <AttendanceAnalytics 
        initialRecords={studentAttendance || []}
        lang={lang} 
      />
    </div>
  )
}
