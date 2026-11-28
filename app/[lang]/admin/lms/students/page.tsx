import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import StudentsClient from './StudentsClient'

export default async function StudentsPage({ params }: { params: Promise<{ lang: string }> }) {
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

  // Fetch students
  const { data: students } = await (adminClient
    .from('students') as any)
    .select(`
      *,
      classes ( name_en, name_ur, level )
    `)
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })

  // Fetch classes for assignment dropdown
  const { data: classes } = await (adminClient
    .from('classes') as any)
    .select('id, name_en, name_ur, level')
    .eq('institution_id', institutionId)
    .order('level', { ascending: true })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Student Management</h2>
        <p className="text-muted-foreground text-sm">Manage enrolled students and assign them to classes/Darajas.</p>
      </div>
      <StudentsClient 
        initialData={students || []} 
        classes={classes || []} 
        lang={lang} 
      />
    </div>
  )
}
