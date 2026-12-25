'use client'

/**
 * Modal Nhập nhanh nhiều Sinh viên cùng lúc.
 * Định dạng mỗi dòng: Họ và tên | Số điện thoại | Năm sinh | Trường đang theo học
 */

import { useState } from 'react'
import { AlertCircle, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import type { CreateStudentInput } from '@/repositories'

export interface BulkImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const SAMPLE_PLACEHOLDER = `Nguyễn Văn Minh | 0912345601 | 2004 | ĐH Bách Khoa TP.HCM
Trần Thị Mai | 0912345602 | 2005 | ĐH Kinh Tế TP.HCM`

export function BulkImportDialog({
  open,
  onOpenChange,
}: BulkImportDialogProps) {
  const { db, session, effectiveAreaId, today, bulkCreateStudents } = useApp()
  const defaultAreaId =
    session?.role === 'ADMIN'
      ? session.areaId ?? db.areas[0]?.id ?? ''
      : effectiveAreaId ?? db.areas[0]?.id ?? ''

  const [areaId, setAreaId] = useState(defaultAreaId)
  const [rawText, setRawText] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [isImporting, setIsImporting] = useState(false)

  const handleImport = async () => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      setErrors(['Vui lòng dán ít nhất 1 dòng dữ liệu sinh viên.'])
      return
    }

    const inputs: CreateStudentInput[] = []
    const parseErrors: string[] = []

    lines.forEach((line, idx) => {
      const parts = line.split(/[|,\t]/).map((p) => p.trim())
      if (parts.length < 4) {
        parseErrors.push(
          `Dòng ${idx + 1}: Thiếu cột (cần đủ 4 cột: Họ tên | SĐT | Năm sinh | Trường).`,
        )
        return
      }
      inputs.push({
        fullName: parts[0],
        phone: parts[1],
        birthYear: Number(parts[2]),
        school: parts[3],
        areaId: areaId || defaultAreaId,
        joinDate: today,
      })
    })

    if (inputs.length === 0) {
      setErrors(parseErrors)
      return
    }

    setIsImporting(true)
    try {
      const res = await bulkCreateStudents(inputs)
      const allErrors = [...parseErrors, ...res.errors]
      if (allErrors.length > 0) {
        setErrors(allErrors)
      } else {
        setRawText('')
        setErrors([])
        onOpenChange(false)
      }
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nhập Nhanh Nhiều Sinh Viên</DialogTitle>
          <DialogDescription>
            Mỗi dòng gồm 4 thông tin ngăn cách bởi dấu gạch đứng <code>|</code>:
            <br />
            <strong>Họ và tên | SĐT | Năm sinh | Trường đang theo học</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="bulk-area">Khu vực áp dụng</Label>
            <Select
              id="bulk-area"
              value={areaId || defaultAreaId}
              onChange={(e) => setAreaId(e.target.value)}
              disabled={session?.role === 'ADMIN'}
            >
              {db.areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="bulk-text">Danh sách sinh viên</Label>
            <textarea
              id="bulk-text"
              rows={6}
              placeholder={SAMPLE_PLACEHOLDER}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full rounded-lg border border-surface-borderStrong bg-white p-3 text-base text-ink-primary placeholder:text-ink-muted focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean"
            />
          </div>

          {errors.length > 0 && (
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-red-200 bg-status-dangerSoft p-3 text-xs text-status-danger">
              <p className="flex items-center gap-1.5 font-bold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Một số dòng chưa thể nhập:
              </p>
              <ul className="list-disc pl-5">
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
          <Button type="button" onClick={handleImport} disabled={isImporting}>
            <Upload className="h-4 w-4" />
            <span>{isImporting ? 'Đang nhập...' : 'Nhập danh sách'}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
