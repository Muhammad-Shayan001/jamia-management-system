export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'nazim'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'accountant'
  | 'receptionist'

type RowShape<T extends object> = T & Record<string, unknown>

type TableDefinition<Row extends Record<string, unknown>> = {
  Row: Row
  Insert: Partial<Row>
  Update: Partial<Row>
  Relationships: []
}

type UnmodeledTable = TableDefinition<Record<string, unknown>>

type ProfileRow = RowShape<{
  id: string
  role: UserRole
  full_name_en: string
  full_name_ur: string | null
  phone: string | null
  avatar_url: string | null
  is_active: boolean | null
  institution_id: string | null
  created_at: string
  updated_at: string
}>

type AcademicSessionRow = RowShape<{
  id: string
  institution_id: string | null
  name: string
  start_date: string
  end_date: string
  is_current: boolean | null
  created_at: string
}>

type ProgramRow = RowShape<{
  id: string
  institution_id: string | null
  name_en: string
  name_ur: string | null
  description: string | null
  is_active: boolean | null
  created_at: string
}>

type LevelRow = RowShape<{
  id: string
  institution_id: string | null
  program_id: string | null
  name_en: string
  name_ur: string | null
  order_index: number | null
  is_active: boolean | null
  created_at: string
}>

type ClassRow = RowShape<{
  id: string
  institution_id: string | null
  campus_id: string | null
  name_en: string
  name_ur: string | null
  level: number
  level_id: string | null
  session_id: string | null
  section: string | null
  capacity: number | null
  created_at: string
}>

type SubjectRow = RowShape<{
  id: string
  institution_id: string | null
  name_en: string
  name_ur: string | null
  class_id: string | null
  code: string | null
  subject_type: string | null
  max_marks: number | null
  passing_marks: number | null
  exam_weight: number | null
  is_active: boolean | null
  created_at: string
}>

type TeacherRow = RowShape<{
  id: string
  profile_id: string | null
  employee_number: string
  name_en: string
  name_ur: string | null
  specialization: string | null
  photo_url: string | null
  hire_date: string | null
  is_active: boolean | null
  institution_id: string | null
  created_at: string
}>

type ClassTeacherAssignmentRow = RowShape<{
  id: string
  class_id: string | null
  teacher_id: string | null
  subject_id: string | null
  is_primary: boolean | null
  session_id: string | null
}>

type ExamRow = RowShape<{
  id: string
  institution_id: string
  campus_id: string | null
  session_id: string | null
  name_en: string
  name_ur: string | null
  exam_type: string
  start_date: string
  end_date: string
  is_published: boolean | null
  created_by: string | null
  created_at: string
  updated_at: string
}>

type ExamSubjectRow = RowShape<{
  id: string
  exam_id: string
  subject_id: string
  class_id: string
  exam_date: string | null
  exam_time: string | null
  duration_minutes: number | null
  room: string | null
  invigilator_id: string | null
  total_marks: number
  passing_marks: number
  written_marks: number | null
  oral_marks: number | null
  practical_marks: number | null
  created_at: string
}>

type MarkRow = RowShape<{
  id: string
  exam_subject_id: string
  student_id: string
  written_obtained: number | null
  oral_obtained: number | null
  practical_obtained: number | null
  total_obtained: number | null
  is_absent: boolean | null
  entered_by: string | null
  entered_at: string | null
  updated_at: string | null
}>

type StudentRow = RowShape<{
  id: string
  profile_id: string | null
  admission_number: string
  name_en: string
  name_ur: string
  father_name_en: string
  father_name_ur: string | null
  cnic_or_bform: string | null
  class_id: string | null
  session_id: string | null
  photo_url: string | null
  guardian_phone: string | null
  guardian_email: string | null
  address: string | null
  enrolled_at: string | null
  is_active: boolean | null
  institution_id: string | null
  created_at: string
}>

type InstitutionRow = RowShape<{
  id: string
  name: string
  urdu_name: string | null
  logo_url: string | null
  domain: string | null
  status: string | null
  plan_id: string | null
  settings: Json | null
  created_at: string
  updated_at: string
}>

type CampusRow = RowShape<{
  id: string
  institution_id: string
  name: string
  address: string | null
  contact_number: string | null
  is_active: boolean | null
  created_at: string | null
  updated_at: string | null
}>

type CampusMembershipRow = RowShape<{
  campus_id: string
  profile_id: string
  created_at: string
}>

type AnnouncementRow = RowShape<{
  id: string
  institution_id: string | null
  title_en: string
  title_ur: string | null
  body_en: string | null
  body_ur: string | null
  target_roles: string[] | null
  target_classes: string[] | null
  send_whatsapp: boolean | null
  send_email: boolean | null
  published_at: string | null
  created_by: string | null
  created_at: string
}>

type DatabaseFunction = {
  Args: Record<string, unknown>
  Returns: unknown
}

export type Database = {
  public: {
    Tables: {
      [key: string]: UnmodeledTable
      profiles: TableDefinition<ProfileRow>
      sessions: TableDefinition<AcademicSessionRow>
      programs: TableDefinition<ProgramRow>
      levels: TableDefinition<LevelRow>
      classes: TableDefinition<ClassRow>
      subjects: TableDefinition<SubjectRow>
      students: TableDefinition<StudentRow>
      teachers: TableDefinition<TeacherRow>
      class_teacher_assignments: TableDefinition<ClassTeacherAssignmentRow>
      exams: TableDefinition<ExamRow>
      exam_subjects: TableDefinition<ExamSubjectRow>
      marks: TableDefinition<MarkRow>
      institutions: TableDefinition<InstitutionRow>
      campuses: TableDefinition<CampusRow>
      campus_memberships: TableDefinition<CampusMembershipRow>
      announcements: TableDefinition<AnnouncementRow>
    }
    Views: Record<string, never>
    Functions: {
      [key: string]: DatabaseFunction
      auth_role: { Args: Record<string, never>; Returns: string | null }
      is_admin: { Args: Record<string, never>; Returns: boolean }
      is_super_admin: { Args: Record<string, never>; Returns: boolean }
      is_accountant: { Args: Record<string, never>; Returns: boolean }
      is_receptionist: { Args: Record<string, never>; Returns: boolean }
      my_teacher_id: { Args: Record<string, never>; Returns: string | null }
      my_student_id: { Args: Record<string, never>; Returns: string | null }
      user_institution_id: { Args: Record<string, never>; Returns: string | null }
      user_can_access_campus: { Args: { target_campus_id: string }; Returns: boolean }
      user_can_manage_campus: { Args: { target_campus_id: string }; Returns: boolean }
      user_can_assign_campus_member: {
        Args: { target_campus_id: string; target_profile_id: string }
        Returns: boolean
      }
    }
    Enums: Record<string, string>
  }
}

// Convenience types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Session = Database['public']['Tables']['sessions']['Row']
export type Class = Database['public']['Tables']['classes']['Row']
export type Subject = Database['public']['Tables']['subjects']['Row']
export type Student = Database['public']['Tables']['students']['Row']
export type Announcement = Database['public']['Tables']['announcements']['Row']
export type Campus = Database['public']['Tables']['campuses']['Row']
export type CampusMembership = Database['public']['Tables']['campus_memberships']['Row']

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type VoucherStatus = 'unpaid' | 'paid' | 'overdue' | 'waived' | 'partial' | 'cancelled'
export type ExamType = string
