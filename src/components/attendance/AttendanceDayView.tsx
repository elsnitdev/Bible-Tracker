'use client'

/**
 * Chế độ Điểm danh Theo Ngày (tối ưu thao tác nhanh 1 chạm):
 * - Mặc định sắp xếp theo độ ưu tiên Chuỗi đọc liên tiếp (`streak_desc`).
 * - Bố cục Lưới nhanh nhiều cột (2 cột Mobile / 3 cột Tablet / 4 cột Desktop) giúp chọn nhiều SV trên 1 hàng,
 *   kèm nút chuyển nhanh sang chế độ Danh sách nếu cần.
 * - Giữ nguyên chuẩn touch target >= 44px, Ocean Blue & White phẳng, và StudentIdentityBlock (ẩn SĐT).
 */

import { useMemo, useState } from 'react'
import {
  CalendarOff,
  Check,
  CheckCheck,
  Flame,
  LayoutGrid,
  List,
  Search,
  Sparkles,
} from 'lucide-react'
import { ACTIVE_WEEKDAY_LABELS } from '@/config/constants'
import {
  EmptyStateCard,
  PaginationBar,
  SortSelect,
  StreakBadge,
  StudentIdentityBlock,
} from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useApp } from '@/context/AppContext'
import {
  useAttendanceActions,
  usePagination,
  useStudentFilterSort,
} from '@/hooks'
import { cn } from '@/lib/cn'
import { formatDateVN, formatShortDateVN } from '@/lib/date'
import {
  buildAttendanceKey,
  calculateStudentStreaks,
  getHolidayForDate,
  isStudentEligibleOnDate,
} from '@/lib/domain'
import type {
  AttendanceDayFilter,
  MonthWeek,
  Student,
} from '@/types/domain'

export interface AttendanceDayViewProps {
  week: MonthWeek
  selectedDate: string
  onSelectDate: (dateStr: string) => void
  students: Student[]
  areaNameMap: Record<string, string>
  showAreaName: boolean
}

type DayLayoutMode = 'grid' | 'list'

export function AttendanceDayView({
  week,
  selectedDate,
  onSelectDate,
  students,
  areaNameMap,
  showAreaName,
}: AttendanceDayViewProps) {
  const {
    db,
    attendanceMap,
    today,
    effectiveAreaId,
    session,
    createHoliday,
    deleteHoliday,
    showToast,
  } = useApp()
  const { toggleStudentAttendance, markAllForDate } = useAttendanceActions()
  const [dayFilter, setDayFilter] = useState<AttendanceDayFilter>('ALL')
  const [layoutMode, setLayoutMode] = useState<DayLayoutMode>('grid')

  const isFutureDate = selectedDate > today
  const holidayForDay = getHolidayForDate(
    selectedDate,
    effectiveAreaId,
    db.holidays,
  )

  const eligibleStudents = useMemo(
    () =>
      students.filter((s) =>
        isStudentEligibleOnDate(s, selectedDate, today, db.holidays),
      ),
    [students, selectedDate, today, db.holidays],
  )

  const enrichedItems = useMemo(() => {
    return eligibleStudents.map((student) => {
      const isRead =
        attendanceMap[buildAttendanceKey(student.id, selectedDate)]?.isRead ===
        true
      const { currentStreak } = calculateStudentStreaks(
        student,
        attendanceMap,
        today,
        db.holidays,
      )
      return {
        student,
        isRead,
        streak: currentStreak,
      }
    })
  }, [eligibleStudents, attendanceMap, selectedDate, today, db.holidays])

  const readCount = useMemo(
    () => enrichedItems.filter((item) => item.isRead).length,
    [enrichedItems],
  )
  const totalEligible = enrichedItems.length
  const progressPct =
    totalEligible > 0 ? Math.round((readCount / totalEligible) * 100) : 0

  const filteredByStatus = useMemo(() => {
    if (dayFilter === 'READ') return enrichedItems.filter((i) => i.isRead)
    if (dayFilter === 'UNREAD') return enrichedItems.filter((i) => !i.isRead)
    return enrichedItems
  }, [enrichedItems, dayFilter])

  // Mặc định ưu tiên sắp xếp theo Chuỗi (Streak cao -> thấp)
  const { searchQuery, setSearchQuery, sortKey, setSortKey, items: sortedItems } =
    useStudentFilterSort(filteredByStatus, 'streak_desc')

  // Mặc định 20 SV/trang cho bố cục lưới nhiều cột giúp điểm danh nhanh, ít phải chuyển trang
  const pagination = usePagination(
    sortedItems,
    [selectedDate, dayFilter, searchQuery, sortKey, effectiveAreaId],
    20,
  )

  const handleToggleHoliday = async () => {
    if (holidayForDay) {
      if (
        session?.role !== 'SUPER_ADMIN' &&
        holidayForDay.areaId === null
      ) {
        showToast(
          'Đây là ngày nghỉ toàn hệ thống (chỉ Super Admin mới gỡ được).',
          'error',
        )
        return
      }
      try {
        await deleteHoliday(holidayForDay.id)
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Không thể gỡ ngày nghỉ.',
          'error',
        )
      }
      return
    }

    try {
      await createHoliday({
        holidayDate: selectedDate,
        title: `Nghỉ lễ ngày ${formatShortDateVN(selectedDate)}`,
        areaId: effectiveAreaId,
      })
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể đánh dấu ngày nghỉ.',
        'error',
      )
    }
  }

  return (
    <div className="space-y-3">
      {/* Dải 6 nút Thứ 2 – Thứ 7 & Tiến độ gọn gàng */}
      <Card>
        <CardContent className="space-y-2.5 p-3">
          <div className="grid grid-cols-6 gap-1.5">
            {week.calendarSlots.slice(0, 6).map((dateStr, idx) => {
              const dayLabel = ACTIVE_WEEKDAY_LABELS[idx]
              if (!dateStr) {
                return (
                  <div
                    key={`blank-${idx}`}
                    className="flex min-h-[48px] flex-col items-center justify-center rounded-lg bg-surface-canvas text-xs text-ink-muted opacity-40"
                  >
                    <span>{dayLabel}</span>
                  </div>
                )
              }

              const isSelected = selectedDate === dateStr
              const isFuture = dateStr > today
              const isHol =
                getHolidayForDate(dateStr, effectiveAreaId, db.holidays) !== null

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => onSelectDate(dateStr)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex min-h-[48px] flex-col items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-colors active:opacity-85',
                    isSelected
                      ? 'border-ocean bg-ocean text-white'
                      : isHol
                        ? 'border-amber-200 bg-status-warningSoft text-status-warning'
                        : isFuture
                          ? 'border-surface-border bg-surface-canvas text-ink-muted'
                          : 'border-surface-border bg-white text-ink-primary hover:bg-ocean-tint',
                  )}
                >
                  <span>{dayLabel}</span>
                  <span className="mt-0.5 text-[11px] opacity-90">
                    {formatShortDateVN(dateStr)}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Thanh tiến độ ngày & hành động nhanh */}
          <div className="flex flex-col gap-2 border-t border-surface-border pt-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="tabular-nums text-ink-primary">
                  Ngày {formatDateVN(selectedDate)}
                </span>
                <span className="tabular-nums text-ocean-dark">
                  {readCount} / {totalEligible} đã đọc ({progressPct}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-ocean transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                variant={holidayForDay ? 'secondary' : 'outline'}
                size="sm"
                onClick={handleToggleHoliday}
                className="flex-1 sm:flex-initial"
              >
                <CalendarOff className="h-4 w-4" aria-hidden="true" />
                <span>
                  {holidayForDay ? 'Bỏ ngày nghỉ' : 'Ngày nghỉ'}
                </span>
              </Button>

              {!holidayForDay && !isFutureDate && totalEligible > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    void markAllForDate(
                      eligibleStudents.map((s) => s.id),
                      selectedDate,
                      readCount < totalEligible,
                    )
                  }
                  className="flex-1 sm:flex-initial"
                >
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {readCount < totalEligible
                      ? 'Chọn tất cả'
                      : 'Bỏ chọn tất cả'}
                  </span>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Thông báo nếu là ngày nghỉ hoặc ngày tương lai */}
      {holidayForDay ? (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-status-warningSoft p-4 text-sm font-medium text-status-warning">
          <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">
              Ngày nghỉ lễ: {holidayForDay.title}
            </p>
            <p className="text-xs opacity-90">
              Ngày này không tính vào mẫu số tỉ lệ (%) và không làm đứt Streak.
            </p>
          </div>
        </div>
      ) : isFutureDate ? (
        <EmptyStateCard
          title="Ngày tương lai chưa thể điểm danh"
          description="Hệ thống chỉ cho phép điểm danh ngày hôm nay hoặc cập nhật bù các ngày trước đó."
        />
      ) : (
        <>
          {/* Thanh tìm kiếm, Sort (mặc định theo Chuỗi) & Chuyển bố cục Lưới/Danh sách */}
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  placeholder="Tìm tên, năm sinh, trường..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="flex items-center gap-2">
                <SortSelect
                  value={sortKey}
                  onChange={setSortKey}
                  className="flex-1 sm:w-52"
                />

                {/* Nút chuyển nhanh Lưới nhiều cột / Danh sách */}
                <div
                  role="group"
                  aria-label="Kiểu hiển thị"
                  className="inline-flex shrink-0 rounded-lg border border-surface-borderStrong bg-white p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setLayoutMode('grid')}
                    aria-label="Hiển thị dạng lưới nhiều cột"
                    aria-pressed={layoutMode === 'grid'}
                    className={cn(
                      'inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md transition-colors',
                      layoutMode === 'grid'
                        ? 'bg-ocean text-white'
                        : 'text-ink-secondary hover:bg-surface-canvas',
                    )}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('list')}
                    aria-label="Hiển thị dạng danh sách"
                    aria-pressed={layoutMode === 'list'}
                    className={cn(
                      'inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md transition-colors',
                      layoutMode === 'list'
                        ? 'bg-ocean text-white'
                        : 'text-ink-secondary hover:bg-surface-canvas',
                    )}
                  >
                    <List className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bộ lọc trạng thái */}
            <div className="flex gap-1.5">
              {(
                [
                  { key: 'ALL', label: `Tất cả (${totalEligible})` },
                  {
                    key: 'UNREAD',
                    label: `Chưa đọc (${totalEligible - readCount})`,
                  },
                  { key: 'READ', label: `Đã đọc (${readCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDayFilter(tab.key)}
                  aria-pressed={dayFilter === tab.key}
                  className={cn(
                    'min-h-[44px] flex-1 rounded-lg border px-2 text-xs font-semibold tabular-nums transition-colors',
                    dayFilter === tab.key
                      ? 'border-ocean bg-ocean text-white'
                      : 'border-surface-border bg-white text-ink-secondary hover:bg-surface-canvas',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Danh sách Sinh viên: Lưới nhanh nhiều cột (mặc định) hoặc Danh sách */}
          {pagination.paginatedItems.length === 0 ? (
            <EmptyStateCard
              title="Không có sinh viên phù hợp"
              description="Thử đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
            />
          ) : layoutMode === 'grid' ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {pagination.paginatedItems.map(({ student, isRead, streak }) => (
                <button
                  key={student.id}
                  type="button"
                  role="checkbox"
                  aria-checked={isRead}
                  aria-label={`${student.fullName}, chuỗi ${streak} ngày, ${isRead ? 'Đã đọc' : 'Chưa đọc'}`}
                  onClick={() =>
                    void toggleStudentAttendance(
                      student.id,
                      selectedDate,
                      isRead,
                    )
                  }
                  className={cn(
                    'group flex min-h-[96px] flex-col justify-between rounded-xl border-2 p-2.5 text-left transition-colors active:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-1',
                    isRead
                      ? 'border-status-success bg-status-successSoft/70'
                      : 'border-surface-border bg-white hover:border-ocean hover:bg-ocean-tint/40',
                  )}
                >
                  {/* Hàng trên: Badge chuỗi ưu tiên + Ô check trạng thái */}
                  <div className="mb-1.5 flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                        streak > 0
                          ? 'bg-status-warningSoft text-status-warning'
                          : 'bg-slate-100 text-ink-muted',
                      )}
                    >
                      <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{streak}</span>
                    </span>

                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
                        isRead
                          ? 'border-status-success bg-status-success text-white'
                          : 'border-surface-borderStrong bg-white text-transparent group-hover:border-ocean',
                      )}
                    >
                      <Check className="h-4 w-4 stroke-[2.75]" />
                    </span>
                  </div>

                  {/* Thông tin sinh viên chuẩn: Họ tên – Năm sinh – Trường (ẩn SĐT) */}
                  <StudentIdentityBlock
                    student={student}
                    areaName={
                      showAreaName ? areaNameMap[student.areaId] : undefined
                    }
                    tile
                    showInactiveBadge={false}
                  />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {pagination.paginatedItems.map(({ student, isRead, streak }) => (
                <button
                  key={student.id}
                  type="button"
                  role="checkbox"
                  aria-checked={isRead}
                  onClick={() =>
                    void toggleStudentAttendance(
                      student.id,
                      selectedDate,
                      isRead,
                    )
                  }
                  className={cn(
                    'flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors active:opacity-85',
                    isRead
                      ? 'border-status-success bg-status-successSoft/60'
                      : 'border-surface-border bg-white hover:border-ocean hover:bg-ocean-tint/40',
                  )}
                >
                  <StudentIdentityBlock
                    student={student}
                    areaName={
                      showAreaName ? areaNameMap[student.areaId] : undefined
                    }
                    showInactiveBadge={false}
                    className="flex-1"
                  />

                  <div className="flex shrink-0 items-center gap-2">
                    <StreakBadge streak={streak} />
                    <span
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-xl border-2 transition-colors',
                        isRead
                          ? 'border-status-success bg-status-success text-white'
                          : 'border-surface-borderStrong bg-white text-transparent',
                      )}
                      aria-hidden="true"
                    >
                      <Check className="h-5 w-5 stroke-[2.5]" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          <PaginationBar
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalItems={pagination.totalItems}
            totalPages={pagination.totalPages}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </>
      )}
    </div>
  )
}
