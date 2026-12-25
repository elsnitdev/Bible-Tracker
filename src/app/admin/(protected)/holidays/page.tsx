'use client'

/**
 * Trang Quản Lý Ngày Nghỉ Lễ (/admin/holidays):
 * - Banner giải thích Chủ Nhật mặc định nghỉ & không làm đứt Streak
 * - Thêm/xóa ngày nghỉ lễ (toàn hệ thống cho Super Admin, riêng khu vực cho Area Admin).
 */

import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarOff,
  Globe,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { EmptyStateCard } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import { formatDateVN, getWeekdayLabelVN } from '@/lib/date'

export default function HolidaysPage() {
  const {
    db,
    session,
    effectiveAreaId,
    today,
    createHoliday,
    deleteHoliday,
    showToast,
  } = useApp()

  const [holidayDate, setHolidayDate] = useState(today)
  const [title, setTitle] = useState('')
  const [scopeAreaId, setScopeAreaId] = useState<string>(
    session?.role === 'ADMIN'
      ? session.areaId ?? ''
      : effectiveAreaId ?? 'SYSTEM',
  )
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const areaNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const a of db.areas) map[a.id] = a.name
    return map
  }, [db.areas])

  const visibleHolidays = useMemo(() => {
    const filtered = db.holidays.filter((h) => {
      if (session?.role === 'ADMIN') {
        return h.areaId === null || h.areaId === session.areaId
      }
      if (effectiveAreaId) {
        return h.areaId === null || h.areaId === effectiveAreaId
      }
      return true
    })
    return [...filtered].sort((a, b) =>
      b.holidayDate.localeCompare(a.holidayDate),
    )
  }, [db.holidays, session, effectiveAreaId])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError('Vui lòng nhập tên hoặc lý do ngày nghỉ lễ.')
      return
    }
    setIsSubmitting(true)
    try {
      const targetAreaId =
        session?.role === 'ADMIN'
          ? session.areaId
          : scopeAreaId === 'SYSTEM'
            ? null
            : scopeAreaId
      await createHoliday({
        holidayDate,
        title,
        areaId: targetAreaId,
      })
      setTitle('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm ngày nghỉ.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteHoliday(id)
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể xóa ngày nghỉ.',
        'error',
      )
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-ink-primary">
          Quản Lý Ngày Nghỉ Lễ
        </h1>
        <p className="text-xs text-ink-secondary">
          Đánh dấu các ngày lễ, trại hè hoặc ngày nghỉ đột xuất không tính điểm danh
        </p>
      </div>

      {/* Banner Chủ Nhật nghỉ mặc định */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-status-warningSoft p-4 text-sm text-status-warning">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-bold">Chủ Nhật hằng tuần mặc định nghỉ cố định</p>
          <p className="mt-0.5 text-xs opacity-90">
            Mỗi tuần tiêu chuẩn tính 6 ngày (Thứ 2 – Thứ 7). Mọi ngày nghỉ (Chủ
            Nhật và ngày lễ bên dưới) đều{' '}
            <strong>không tính vào mẫu số %</strong> và{' '}
            <strong>không làm đứt chuỗi Streak</strong> của sinh viên.
          </p>
        </div>
      </div>

      {/* Form thêm ngày nghỉ */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <CalendarOff className="h-4 w-4 text-ocean" />
            <span>Thêm Ngày Nghỉ Lễ Mới</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="hol-date">Ngày nghỉ *</Label>
                <Input
                  id="hol-date"
                  type="date"
                  required
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="hol-title">Tên / Lý do ngày nghỉ *</Label>
                <Input
                  id="hol-title"
                  required
                  placeholder="Ví dụ: Lễ Phục Sinh, Trại Hè Sinh Viên..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </div>

            {session?.role === 'SUPER_ADMIN' && (
              <div className="space-y-1">
                <Label htmlFor="hol-scope">Phạm vi áp dụng</Label>
                <Select
                  id="hol-scope"
                  value={scopeAreaId}
                  onChange={(e) => setScopeAreaId(e.target.value)}
                >
                  <option value="SYSTEM">Toàn hệ thống (Tất cả khu vực)</option>
                  {db.areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      Riêng: {a.name}
                    </option>
                  ))}
                </Select>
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

            <Button type="submit" disabled={isSubmitting}>
              <Plus className="h-4 w-4" />
              <span>{isSubmitting ? 'Đang lưu...' : 'Thêm ngày nghỉ'}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danh sách ngày nghỉ lễ */}
      {visibleHolidays.length === 0 ? (
        <EmptyStateCard
          title="Chưa có ngày nghỉ lễ nào"
          description="Thêm ngày nghỉ lễ ở khung phía trên nếu cần."
        />
      ) : (
        <div className="space-y-2">
          {visibleHolidays.map((hol) => {
            const canDelete =
              session?.role === 'SUPER_ADMIN' ||
              (hol.areaId !== null && hol.areaId === session?.areaId)

            return (
              <div
                key={hol.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-surface-border bg-white p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-ocean-tint px-2 py-0.5 text-xs font-bold tabular-nums text-ocean-dark">
                      {getWeekdayLabelVN(hol.holidayDate)} ·{' '}
                      {formatDateVN(hol.holidayDate)}
                    </span>
                    {hol.areaId === null ? (
                      <Badge variant="ocean">
                        <Globe className="h-3 w-3" />
                        Toàn hệ thống
                      </Badge>
                    ) : (
                      <Badge variant="neutral">
                        <MapPin className="h-3 w-3" />
                        {areaNameMap[hol.areaId] ?? 'Khu vực'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-bold text-ink-primary">
                    {hol.title}
                  </p>
                </div>

                {canDelete && (
                  <Button
                    type="button"
                    variant="dangerOutline"
                    size="icon"
                    onClick={() => void handleDelete(hol.id)}
                    aria-label={`Xóa ngày nghỉ ${hol.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
