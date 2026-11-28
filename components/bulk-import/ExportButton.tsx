'use client'

import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { exportToExcel } from '@/lib/export-utils'

interface ExportButtonProps {
  filename: string
  /** Either pass inline data OR a fetchData function — not both */
  data?: any[]
  fetchData?: () => Promise<any[]>
  label?: string
}

export function ExportButton({ filename, data, fetchData, label }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const rows = data ?? (fetchData ? await fetchData() : [])
      if (rows.length === 0) {
        alert('No data to export.')
        return
      }
      exportToExcel(rows, filename)
    } catch (err) {
      console.error(err)
      alert('Failed to export data')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Button
      variant="outline"
      className="text-primary border-primary/20 gap-2"
      onClick={handleExport}
      disabled={isExporting}
    >
      <Download className="w-4 h-4 rtl:ml-2 ltr:mr-0" />
      {isExporting ? 'Exporting...' : (label || 'Export')}
    </Button>
  )
}
