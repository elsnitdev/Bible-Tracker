'use client'

/**
 * Modal Thêm / Chỉnh sửa Sinh viên (có SĐT phục vụ tra cứu, Năm sinh, Trường, Ngày tham gia,
 * và chuyển trạng thái Tạm nghỉ không xóa cứng để bảo toàn thống kê cũ).
 */

import { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { BIRTH_YEAR_MAX, BIRTH_YEAR_MIN } from '@/config/constants'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useApp } from '@/context/AppContext'
import type { Student } from '@/types/domain'

export interface StudentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingStudent: Student | null
}

export function StudentFormDialog({
  open,
  onOpenChange,
  editingStudent,
}: StudentFormDialogProps) {
  const { db, session, effectiveAreaId, today, createStudent, updateStudent } =
    useApp()

  const defaultAreaId =
    session?.role === 'ADMIN'
      ? session.areaId ?? db.areas[0]?.id ?? ''
      : effectiveAreaId ?? db.areas[0]?.id ?? ''

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [birthYear, setBirthYear] = useState('2004')
  const [school, setSchool] = useState('')
  const [areaId, setAreaId] = useState(defaultAreaId)
  const [joinDate, setJoinDate] = useState(today)
  const [isActive, setIsActive] = useState(true)
  const [inactiveDate, setInactiveDate] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (editingStudent) {
      setFullName(editingStudent.fullName)
      setPhone(editingStudent.phone)
      setBirthYear(String(editingStudent.birthYear))
      setSchool(editingStudent.school)
      setAreaId(editingStudent.areaId)
      setJoinDate(editingStudent.joinDate)
      setIsActive(editingStudent.isActive)
      setInactiveDate(editingStudent.inactiveDate ?? today)
      setNote(editingStudent.note ?? '')
    } else {
      setFullName('')
      setPhone('')
      setBirthYear('2004')
      setSchool('')
      setAreaId(defaultAreaId)
      setJoinDate(today)
      setIsActive(true)
      setInactiveDate('')
      setNote('')
    }
  }, [open, editingStudent, defaultAreaId, today])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSaving(true)

    try {
      const parsedYear = Number(birthYear)
      if (editingStudent) {
        await updateStudent(editingStudent.id, {
          fullName,
          phone,
          birthYear: parsedYear,
          school,
          areaId,
          joinDate,
          isActive,
          inactiveDate: isActive ? null : inactiveDate || today,
          note,
        })
      } else {
        await createStudent({
          fullName,
          phone,
          birthYear: parsedYear,
          school,
          areaId,
          joinDate,
          note,
        })
      }
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu sinh viên.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editingStudent ? 'Chỉnh Sửa Sinh Viên' : 'Thêm Sinh Viên Mới'}
          </DialogTitle>
          <DialogDescription>
            Số điện thoại chỉ dùng để sinh viên tự tra cứu tiến độ cá nhân và
            được ẩn trong mọi danh sách quản trị.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <Label htmlFor="stu-name">Họ và tên *</Label>
            <Input
              id="stu-name"
              required
              placeholder="Nguyễn Văn A"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="stu-phone">Số điện thoại (Unique) *</Label>
              <Input
                id="stu-phone"
                type="tel"
                required
                placeholder="0901234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="stu-birth">
                Năm sinh ({BIRTH_YEAR_MIN}–{BIRTH_YEAR_MAX}) *
              </Label>
              <Input
                id="stu-birth"
                type="number"
                required
                min={BIRTH_YEAR_MIN}
                max={BIRTH_YEAR_MAX}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="stu-school">Trường đang theo học *</Label>
            <Input
              id="stu-school"
              required
              placeholder="ĐH Bách Khoa TP.HCM"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="stu-area">Khu vực *</Label>
              <Select
                id="stu-area"
                value={areaId}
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
              <Label htmlFor="stu-join">Ngày tham gia *</Label>
              <Input
                id="stu-join"
                type="date"
                required
                value={joinDate}
                onChange={(e) => setJoinDate(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="stu-note">Ghi chú</Label>
            <Input
              id="stu-note"
              placeholder="Ghi chú thêm (không bắt buộc)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {editingStudent && (
            <div className="space-y-3 rounded-xl border border-surface-border bg-surface-canvas p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    Đang sinh hoạt
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Tắt để chuyển sang Tạm nghỉ (bảo toàn lịch sử thống kê cũ)
                  </p>
                </div>
                <Switch
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  aria-label="Trạng thái sinh hoạt"
                />
              </div>

              {!isActive && (
                <div className="space-y-1">
                  <Label htmlFor="stu-inactive">Ngày bắt đầu tạm nghỉ</Label>
                  <Input
                    id="stu-inactive"
                    type="date"
                    value={inactiveDate}
                    onChange={(e) => setInactiveDate(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-status-dangerSoft p-3 text-sm text-status-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Đang lưu...' : editingStudent ? 'Lưu thay đổi' : 'Thêm sinh viên'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
