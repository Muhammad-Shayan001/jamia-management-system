'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus, UserCog, Search, Upload } from 'lucide-react'
import { BulkImportModal } from '@/components/bulk-import/BulkImportModal'
import { ExportButton } from '@/components/bulk-import/ExportButton'
import { createTeacherAccount } from '@/lib/actions/managed-accounts'
import type { Database } from '@/lib/supabase/types'

type TeacherRecord = Database['public']['Tables']['teachers']['Row']

export default function TeachersClient({ initialData, lang }: { initialData: TeacherRecord[], lang: string }) {
  const [teacherOverride, setTeacherOverride] = useState<TeacherRecord[] | null>(null)
  const teachers = teacherOverride ?? initialData
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const isRtl = lang === 'ur'
  
  const [formData, setFormData] = useState({
    name_en: '',
    name_ur: '',
    email: '',
    employee_number: '',
    specialization: '',
  })

  const handleCreate = async () => {
    setLoading(true)
    try {
      const result = await createTeacherAccount({
        nameEn: formData.name_en,
        nameUr: formData.name_ur,
        email: formData.email,
        employeeNumber: formData.employee_number,
        specialization: formData.specialization,
        lang,
      })

      if (!result.success) {
        toast.error('Failed to add teacher: ' + result.error)
        return
      }

      toast.success(isRtl ? 'استاد کامیابی سے شامل کر دیا گیا' : 'Teacher added successfully!')
      setTeacherOverride((current) => [result.teacher, ...(current ?? initialData)])
      setOpen(false)
      setFormData({ name_en: '', name_ur: '', email: '', employee_number: '', specialization: '' })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add teacher.')
    } finally {
      setLoading(false)
    }
  }

  const exportData = teachers.map((t) => ({
    employee_number: t.employee_number,
    name_en: t.name_en,
    name_ur: t.name_ur || '',
    specialization: t.specialization || '',
    is_active: t.is_active ? 'Active' : 'Inactive',
  }))

  const filtered = teachers.filter(t => 
    t.name_en?.toLowerCase().includes(search.toLowerCase()) || 
    t.employee_number?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder={isRtl ? 'اساتذہ تلاش کریں...' : 'Search teachers...'}
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <ExportButton
            data={exportData}
            filename="teachers-export"
            label={isRtl ? 'برآمد کریں (CSV)' : 'Export CSV'}
          />

          <Button
            variant="outline"
            onClick={() => setImportOpen(true)}
            className="gap-2"
          >
            <Upload className="w-4 h-4" />
            {isRtl ? 'بلک درآمد (CSV)' : 'Bulk Import CSV'}
          </Button>

          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {isRtl ? 'نیا استاد شامل کریں' : 'Add Teacher'}
          </Button>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{isRtl ? 'نیا استاد رجسٹر کریں' : 'Register New Teacher (Ustad)'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>{isRtl ? 'مکمل نام (انگریزی)' : 'Full Name (English)'}</Label>
                <Input value={formData.name_en} onChange={e => setFormData({...formData, name_en: e.target.value})} placeholder="e.g. Mufti Tariq" />
              </div>
              <div className="space-y-2">
                <Label>{isRtl ? 'مکمل نام (اردو)' : 'Full Name (Urdu)'}</Label>
                <Input value={formData.name_ur} onChange={e => setFormData({...formData, name_ur: e.target.value})} dir="rtl" />
              </div>
              <div className="space-y-2">
                <Label>{isRtl ? 'ای میل (لاگ اِن)' : 'Login Email'}</Label>
                <Input type="email" autoComplete="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label>{isRtl ? 'ملازم شناختی نمبر' : 'Employee ID (Optional)'}</Label>
                <Input value={formData.employee_number} onChange={e => setFormData({...formData, employee_number: e.target.value})} placeholder="Auto-generated if blank" />
              </div>
              <div className="space-y-2">
                <Label>{isRtl ? 'تخصص / شعبہ' : 'Specialization (Takhassus)'}</Label>
                <Input value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} placeholder="e.g. Fiqh, Hadith, Hifz" />
              </div>
              <p className="text-sm text-muted-foreground">
                {isRtl
                  ? 'استاد کو محفوظ دعوتی ای میل بھیجی جائے گی تاکہ وہ اپنا پاس ورڈ خود مقرر کرے۔'
                  : 'A secure invitation will be emailed so the teacher can set their own password.'}
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{isRtl ? 'منسوخ' : 'Cancel'}</Button>
              <Button onClick={handleCreate} disabled={loading || !formData.name_en.trim() || !formData.email.trim()}>
                {loading ? (isRtl ? 'شامل ہو رہا ہے...' : 'Adding...') : (isRtl ? 'شامل کریں' : 'Add Teacher')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead>{isRtl ? 'ملازم نمبر' : 'Emp ID'}</TableHead>
              <TableHead>{isRtl ? 'نام (انگریزی)' : 'Name (English)'}</TableHead>
              <TableHead>{isRtl ? 'نام (اردو)' : 'Name (Urdu)'}</TableHead>
              <TableHead>{isRtl ? 'تخصص' : 'Specialization'}</TableHead>
              <TableHead>{isRtl ? 'حالت' : 'Status'}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(t => (
              <TableRow key={t.id}>
                <TableCell className="font-medium text-xs font-mono">{t.employee_number}</TableCell>
                <TableCell>{t.name_en}</TableCell>
                <TableCell dir="rtl" className="font-urdu">{t.name_ur}</TableCell>
                <TableCell>{t.specialization || '—'}</TableCell>
                <TableCell>
                  <Badge variant={t.is_active ? 'default' : 'secondary'}>
                    {t.is_active ? (isRtl ? 'فعال' : 'Active') : (isRtl ? 'غیر فعال' : 'Inactive')}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                  <UserCog className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium">{isRtl ? 'کوئی استاد نہیں ملا' : 'No teachers found'}</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <BulkImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        type="teachers"
        lang={lang}
        onSuccess={() => {
          toast.success(isRtl ? 'درآمد مکمل ہو گئی' : 'Import completed!')
          setImportOpen(false)
          setTeacherOverride(null)
          router.refresh()
        }}
      />
    </div>
  )
}
