'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { Search, GraduationCap, Upload, Plus } from 'lucide-react'
import { BulkImportModal } from '@/components/bulk-import/BulkImportModal'
import { ExportButton } from '@/components/bulk-import/ExportButton'
import { assignStudentClass, createStudentAccount } from '@/lib/actions/managed-accounts'
import type { Database } from '@/lib/supabase/types'

type ClassOption = Pick<
  Database['public']['Tables']['classes']['Row'],
  'id' | 'name_en' | 'name_ur' | 'level'
>
type StudentRecord = Database['public']['Tables']['students']['Row'] & {
  classes: ClassOption | null
}

export default function StudentsClient({
  initialData,
  classes,
  lang,
}: {
  initialData: StudentRecord[]
  classes: ClassOption[]
  lang: string
}) {
  const [studentOverride, setStudentOverride] = useState<StudentRecord[] | null>(null)
  const students = studentOverride ?? initialData
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null)
  const [selectedClass, setSelectedClass] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const isRtl = lang === 'ur'
  const [studentForm, setStudentForm] = useState({
    nameEn: '',
    nameUr: '',
    fatherNameEn: '',
    email: '',
    admissionNumber: '',
    guardianPhone: '',
    guardianEmail: '',
    classId: '',
  })

  const handleCreateStudent = async () => {
    setLoading(true)
    try {
      const result = await createStudentAccount({
        ...studentForm,
        classId: studentForm.classId || undefined,
        lang,
      })

      if (!result.success) {
        toast.error('Failed to add student: ' + result.error)
        return
      }

      toast.success(
        isRtl
          ? 'طالب علم شامل کر دیا گیا؛ دعوتی ای میل بھیج دی گئی ہے۔'
          : 'Student added and invitation email sent.'
      )
      const selectedClassOption = classes.find((classItem) => classItem.id === result.student.class_id) || null
      setStudentOverride((current) => [
        { ...result.student, classes: selectedClassOption },
        ...(current ?? initialData),
      ])
      setAddOpen(false)
      setStudentForm({
        nameEn: '',
        nameUr: '',
        fatherNameEn: '',
        email: '',
        admissionNumber: '',
        guardianPhone: '',
        guardianEmail: '',
        classId: '',
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add student.')
    } finally {
      setLoading(false)
    }
  }

  const handleAssignClass = async () => {
    if (!selectedStudent || !selectedClass) {
      toast.error(isRtl ? 'طالب علم اور کلاس منتخب کریں۔' : 'Select a student and class.')
      return
    }
    setLoading(true)
    try {
      const result = await assignStudentClass({ studentId: selectedStudent.id, classId: selectedClass, lang })
      if (!result.success) {
        toast.error('Failed to assign class: ' + result.error)
        return
      }

      toast.success(isRtl ? 'کلاس کامیابی سے تفویض کی گئی!' : 'Student assigned successfully!')
      const assignedClass = classes.find((classItem) => classItem.id === selectedClass) || null
      setStudentOverride(
        students.map((s) =>
          s.id === selectedStudent.id
            ? { ...s, class_id: selectedClass, classes: assignedClass }
            : s
        )
      )
      setOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to assign class.')
    } finally {
      setLoading(false)
    }
  }

  // Build export data for CSV
  const exportData = students.map((s) => ({
    admission_number: s.admission_number,
    name_en: s.name_en,
    name_ur: s.name_ur || '',
    father_name_en: s.father_name_en || '',
    guardian_phone: s.guardian_phone || '',
    guardian_email: s.guardian_email || '',
    class: s.classes?.name_en || 'Unassigned',
    is_active: s.is_active ? 'Yes' : 'No',
  }))

  const filtered = students.filter(
    (s) =>
      s.name_en?.toLowerCase().includes(search.toLowerCase()) ||
      s.admission_number?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={isRtl ? 'طلباء تلاش کریں...' : 'Search students...'}
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button onClick={() => setAddOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {isRtl ? 'نیا طالب علم شامل کریں' : 'Add Student'}
          </Button>

          {/* Export */}
          <ExportButton
            data={exportData}
            filename="students-export"
            label={isRtl ? 'برآمد کریں (CSV)' : 'Export CSV'}
          />

          {/* Bulk Import */}
          <Button
            variant="outline"
            onClick={() => setImportOpen(true)}
            className="gap-2"
          >
            <Upload className="w-4 h-4" />
            {isRtl ? 'بلک درآمد (CSV)' : 'Bulk Import CSV'}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <p className="text-xs text-muted-foreground">
        {isRtl
          ? `${filtered.length} طالب علم دکھائے جا رہے ہیں`
          : `Showing ${filtered.length} of ${students.length} students`}
      </p>

      {/* Table */}
      <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead>{isRtl ? 'داخلہ نمبر' : 'Admission No'}</TableHead>
              <TableHead>{isRtl ? 'نام (انگریزی)' : 'Name (English)'}</TableHead>
              <TableHead>{isRtl ? 'نام (اردو)' : 'Name (Urdu)'}</TableHead>
              <TableHead>{isRtl ? 'کلاس / درجہ' : 'Current Class/Daraja'}</TableHead>
              <TableHead>{isRtl ? 'حالت' : 'Status'}</TableHead>
              <TableHead>{isRtl ? 'عمل' : 'Action'}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium text-xs font-mono">{s.admission_number}</TableCell>
                <TableCell>{s.name_en}</TableCell>
                <TableCell dir="rtl" className="font-urdu">{s.name_ur}</TableCell>
                <TableCell>
                  {s.classes ? (
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400">
                      {lang === 'ur' && s.classes.name_ur ? s.classes.name_ur : s.classes.name_en}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">{isRtl ? 'غیر تفویض' : 'Unassigned'}</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={s.is_active ? 'default' : 'destructive'} className="text-xs">
                    {s.is_active ? (isRtl ? 'فعال' : 'Active') : (isRtl ? 'غیر فعال' : 'Inactive')}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedStudent(s)
                      setSelectedClass(s.class_id || '')
                      setOpen(true)
                    }}
                  >
                    {isRtl ? 'کلاس تفویض کریں' : 'Assign Class'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                  <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium">
                    {isRtl ? 'کوئی طالب علم نہیں ملا' : 'No students found'}
                  </p>
                  <p className="text-xs mt-1">
                    {isRtl
                      ? 'داخلہ سیکشن سے طلباء کو رجسٹر کریں یا CSV سے درآمد کریں'
                      : 'Register students via Admissions or use Bulk Import CSV above'}
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Assign Class Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isRtl ? 'کلاس / درجہ تفویض کریں' : 'Assign Daraja / Class'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              {isRtl ? 'طالب علم:' : 'Student:'}{' '}
              <strong>{selectedStudent?.name_en}</strong>
            </p>
            <div className="space-y-2">
              <Label>{isRtl ? 'کلاس منتخب کریں' : 'Select Class'}</Label>
              <Select value={selectedClass} onValueChange={(v) => setSelectedClass(v || '')}>
                <SelectTrigger>
                  <SelectValue placeholder={isRtl ? 'کلاس چنیں...' : 'Select a class...'} />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name_en} {c.name_ur ? `(${c.name_ur})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {isRtl ? 'منسوخ' : 'Cancel'}
            </Button>
            <Button onClick={handleAssignClass} disabled={loading || !selectedClass}>
              {loading ? (isRtl ? 'محفوظ ہو رہا ہے...' : 'Saving...') : (isRtl ? 'محفوظ کریں' : 'Save Assignment')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isRtl ? 'نیا طالب علم رجسٹر کریں' : 'Register New Student'}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] space-y-4 overflow-y-auto py-4">
            <div className="space-y-2">
              <Label>{isRtl ? 'مکمل نام (انگریزی)' : 'Full Name (English)'}</Label>
              <Input value={studentForm.nameEn} onChange={(e) => setStudentForm({ ...studentForm, nameEn: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'مکمل نام (اردو)' : 'Full Name (Urdu)'}</Label>
              <Input value={studentForm.nameUr} onChange={(e) => setStudentForm({ ...studentForm, nameUr: e.target.value })} dir="rtl" />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'والد کا نام' : 'Father Name'}</Label>
              <Input value={studentForm.fatherNameEn} onChange={(e) => setStudentForm({ ...studentForm, fatherNameEn: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'طالب علم کا لاگ اِن ای میل' : 'Student Login Email'}</Label>
              <Input type="email" autoComplete="email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'داخلہ نمبر (اختیاری)' : 'Admission Number (Optional)'}</Label>
              <Input value={studentForm.admissionNumber} onChange={(e) => setStudentForm({ ...studentForm, admissionNumber: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'سرپرست کا فون' : 'Guardian Phone'}</Label>
              <Input type="tel" value={studentForm.guardianPhone} onChange={(e) => setStudentForm({ ...studentForm, guardianPhone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'سرپرست کا ای میل (اختیاری)' : 'Guardian Email (Optional)'}</Label>
              <Input type="email" value={studentForm.guardianEmail} onChange={(e) => setStudentForm({ ...studentForm, guardianEmail: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{isRtl ? 'کلاس (اختیاری)' : 'Class (Optional)'}</Label>
              <Select value={studentForm.classId} onValueChange={(value) => setStudentForm({ ...studentForm, classId: value || '' })}>
                <SelectTrigger>
                  <SelectValue placeholder={isRtl ? 'کلاس منتخب کریں...' : 'Select a class...'} />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((classItem) => (
                    <SelectItem key={classItem.id} value={classItem.id}>
                      {classItem.name_en} {classItem.name_ur ? `(${classItem.name_ur})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground">
              {isRtl
                ? 'طالب علم کو محفوظ دعوتی ای میل بھیجی جائے گی تاکہ وہ اپنا پاس ورڈ خود مقرر کرے۔'
                : 'A secure invitation will be emailed so the student can set their own password.'}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>{isRtl ? 'منسوخ' : 'Cancel'}</Button>
            <Button
              onClick={handleCreateStudent}
              disabled={loading || !studentForm.nameEn.trim() || !studentForm.fatherNameEn.trim() || !studentForm.email.trim()}
            >
              {loading ? (isRtl ? 'شامل ہو رہا ہے...' : 'Adding...') : (isRtl ? 'طالب علم شامل کریں' : 'Add Student')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Import Modal */}
      <BulkImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        type="students"
        lang={lang}
        onSuccess={() => {
          toast.success(isRtl ? 'درآمد مکمل ہو گئی' : 'Import completed!')
          setImportOpen(false)
          setStudentOverride(null)
          router.refresh()
        }}
      />
    </div>
  )
}
