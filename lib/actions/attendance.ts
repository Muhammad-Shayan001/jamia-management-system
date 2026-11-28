'use server'

import { createClient } from '@/lib/supabase/server'

export interface MarkAttendanceParams {
  userId: string
  role: 'student' | 'teacher'
  classId?: string
  gate?: string
  status?: 'present' | 'absent' | 'late' | 'leave'
}

export async function markAttendance(params: MarkAttendanceParams) {
  const supabase = await createClient()

  // Get current authenticated user
  const {
    data: { user: caller },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) return { error: userError.message }
  if (!caller) {
    return { error: 'Not authenticated. Please log in.' }
  }

  const { data: callerProfile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, is_active')
    .eq('id', caller.id)
    .maybeSingle()

  if (profileError) return { error: profileError.message }
  if (!callerProfile || callerProfile.is_active !== true) {
    return { error: 'Account is inactive or has no profile.' }
  }

  const callerRole = callerProfile.role

  const today = new Date().toISOString().split('T')[0]
  const status = params.status || 'present'

  // RULE 4: A STUDENT NEVER SELF-MARKS. BLOCK OUTRIGHT.
  if (callerRole === 'student') {
    return { error: 'Students cannot self-mark attendance. Please have your Ustad scan your card.' }
  }

  // RULE 1: Teacher marking a STUDENT via QR scan
  if (callerRole === 'teacher' && params.role === 'student') {
    // Look up the actual student row ID using the profile_id (params.userId)
    const { data: studentRecord } = await (supabase
      .from('students')
      .select('id, class_id')
      .eq('profile_id', params.userId)
      .single()) as any
      
    if (!studentRecord) return { error: 'Student record not found for this QR code.' }

    const { error } = await (supabase.from('attendance') as any).upsert({
      user_id: params.userId,
      student_id: studentRecord.id,
      role: 'student',
      date: today,
      status: status,
      marked_by: caller.id,
      scan_method: 'qr_scanned_by_teacher',
      gate: params.gate || 'Classroom Door',
      class_id: params.classId || studentRecord.class_id,
      check_in_time: new Date().toISOString(),
    })

    if (error) return { error: error.message }
    return { success: true, method: 'qr_scanned_by_teacher' }
  }

  // RULE 2: Teacher marking THEMSELF (self-scan at staff gate only)
  if (callerRole === 'teacher' && params.role === 'teacher' && caller.id === params.userId) {
    const { error } = await (supabase.from('attendance') as any).upsert({
      user_id: caller.id,
      role: 'teacher',
      date: today,
      status: status,
      marked_by: caller.id,
      scan_method: 'qr_self',
      gate: params.gate || 'Staff Gate Kiosk',
      check_in_time: new Date().toISOString(),
    })

    if (error) return { error: error.message }
    return { success: true, method: 'qr_self' }
  }

  // RULE 3: Nazim / Super Admin marking ANY teacher (manual override, late arrival, approved leave)
  if (['nazim', 'admin', 'super_admin'].includes(callerRole) && params.role === 'teacher') {
    const { error } = await (supabase.from('attendance') as any).upsert({
      user_id: params.userId,
      role: 'teacher',
      date: today,
      status: status,
      marked_by: caller.id,
      scan_method: 'manual',
      gate: params.gate || 'Admin Office',
      check_in_time: new Date().toISOString(),
    })

    if (error) return { error: error.message }
    return { success: true, method: 'manual' }
  }

  // Rule 5: Nazim / Super Admin marking a student manually
  if (['nazim', 'admin', 'super_admin'].includes(callerRole) && params.role === 'student') {
    const { data: studentRecord } = await (supabase
      .from('students')
      .select('id, class_id')
      .eq('profile_id', params.userId)
      .single()) as any
      
    if (!studentRecord) return { error: 'Student record not found.' }

    const { error } = await (supabase.from('attendance') as any).upsert({
      user_id: params.userId,
      student_id: studentRecord.id,
      role: 'student',
      date: today,
      status: status,
      marked_by: caller.id,
      scan_method: 'manual',
      gate: params.gate || 'Admin Office',
      class_id: params.classId || studentRecord.class_id,
      check_in_time: new Date().toISOString(),
    })

    if (error) return { error: error.message }
    return { success: true, method: 'manual' }
  }

  return { error: 'Unauthorized attendance action.' }
}
