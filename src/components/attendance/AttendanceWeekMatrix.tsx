'use client'

/**
 * Chế độ Bảng Tuần (T2 – T7):
 * - Cột tên ghim cố định bên trái (sticky left-0), ô chạm tối thiểu 44×44px
 * - Cột % Tuần, dòng tổng cuối bảng, Tìm kiếm, Sort, Phân trang.
 */

import { useMemo } from 'react'
import { Check, Flame, Search } from 'lucide-react'
import { ACTIVE_WEEKDAY_LABELS } from '@/config/constants'
import {
  EmptyStateCard,
  PaginationBar,
  RateBadge,
  SortSelect,
  StudentIdentityBlock,
} from '@/components/shared'
import { Input } from '@/components/ui/input'
import { useApp } from '@/context/AppContext'
import {
  useAttendanceActions,
  usePagination,
  useStudentFilterSort,
} from '@/hooks'
import { cn } from '@/lib/cn'
import { formatShortDateVN } from '@/lib/date'
import {
  buildAttendanceKey,
  calculateStudentPeriodStats,
  calculateStudentStreaks,
  isOffDay,
  isStudentEligibleOnDate,
} from '@/lib/domain'
import type { MonthWeek, Student } from '@/types/domain'

export interface AttendanceWeekMatrixProps {
  week: MonthWeek
  students: Student[]
  areaNameMap: Record<string, string>
  showAreaName: boolean
}

export function AttendanceWeekMatrix({
  week,
  students,
  areaNameMap,
  showAreaName,
}: AttendanceWeekMatrixProps) {
  const { db, attendanceMap, today, effectiveAreaId } = useApp()
  const { toggleStudentAttendance } = useAttendanceActions()

  const activeStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.joinDate > week.endDate) return false
        if (!s.isActive && s.inactiveDate && s.inactiveDate < week.startDate) {
          return false
        }
        return true
      }),
    [students, week],
  )

  const rows = useMemo(() => {
    return activeStudents.map((student) => {
      const weekStats = calculateStudentPeriodStats(
        student,
        week.startDate,
        week.endDate,
        today,
        attendanceMap,
        db.holidays,
      )
      const { currentStreak } = calculateStudentStreaks(
        student,
        attendanceMap,
        today,
        db.holidays,
      )
      return {
        student,
        weekStats,
        streak: currentStreak,
        rate: weekStats.rate,
      }
    })
  }, [activeStudents, week, today, attendanceMap, db.holidays])

  const { searchQuery, setSearchQuery, sortKey, setSortKey, items: sortedRows } =
    useStudentFilterSort(rows, 'streak_desc')

  const pagination = usePagination(
    sortedRows,
    [week.startDate, searchQuery, sortKey, effectiveAreaId],
    20,
  )

  const weekSlots = week.calendarSlots.slice(0, 6)

  // Dòng tổng theo từng ngày trên toàn bộ danh sách đang lọc
  const dailyTotals = useMemo(() => {
    return weekSlots.map((dateStr) => {
      if (!dateStr) return { read: 0, total: 0 }
      let read = 0
      let total = 0
      for (const { student } of sortedRows) {
        if (isStudentEligibleOnDate(student, dateStr, today, db.holidays)) {
          total += 1
          if (attendanceMap[buildAttendanceKey(student.id, dateStr)]?.isRead) {
            read += 1
          }
        }
      }
      return { read, total }
    })
  }, [weekSlots, sortedRows, today, db.holidays, attendanceMap])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            placeholder="Tìm tên, năm sinh, trường..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <SortSelect value={sortKey} onChange={setSortKey} />
      </div>

      {pagination.paginatedItems.length === 0 ? (
        <EmptyStateCard
          title="Không có sinh viên trong tuần này"
          description="Thử đổi từ khóa tìm kiếm hoặc chọn tuần khác."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-white shadow-sm">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-surface-border bg-surface-canvas text-xs font-bold text-ink-secondary">
                <th className="sticky left-0 z-20 min-w-[165px] max-w-[200px] border-r border-surface-border bg-surface-canvas px-3 py-2.5">
                  Sinh viên
                </th>
                {weekSlots.map((dateStr, idx) => (
                  <th
                    key={`head-${idx}`}
                    className="min-w-[54px] px-1 py-2 text-center tabular-nums"
                  >
                    <div>{ACTIVE_WEEKDAY_LABELS[idx]}</div>
                    <div className="text-[10px] font-medium text-ink-muted">
                      {dateStr ? formatShortDateVN(dateStr) : '—'}
                    </div>
                  </th>
                ))}
                <th className="min-w-[68px] border-l border-surface-border px-2 py-2 text-center">
                  % Tuần
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-surface-border">
              {pagination.paginatedItems.map(({ student, weekStats, streak }) => (
                <tr key={student.id} className="hover:bg-ocean-tint/30">
                  <td className="sticky left-0 z-10 min-w-[165px] max-w-[205px] border-r border-surface-border bg-white px-2.5 py-1.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <StudentIdentityBlock
                        student={student}
                        areaName={showAreaName ? areaNameMap[student.areaId] : undefined}
                        compact
                        className="flex-1"
                      />
                      <span
                        title={`Chuỗi hiện tại: ${streak} ngày`}
                        className={cn(
                          'mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                          streak > 0
                            ? 'bg-status-warningSoft text-status-warning'
                            : 'bg-slate-100 text-ink-muted',
                        )}
                      >
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        {streak}
                      </span>
                    </div>
                  </td>

                  {weekSlots.map((dateStr, idx) => {
                    if (!dateStr) {
                      return (
                        <td
                          key={`${student.id}-empty-${idx}`}
                          className="bg-surface-canvas/60 px-1 py-1.5 text-center text-xs text-ink-muted"
                        >
                          —
                        </td>
                      )
                    }

                    const off = isOffDay(dateStr, student.areaId, db.holidays)
                    const eligible = isStudentEligibleOnDate(
                      student,
                      dateStr,
                      today,
                      db.holidays,
                    )
                    const isRead =
                      attendanceMap[buildAttendanceKey(student.id, dateStr)]
                        ?.isRead === true

                    if (off) {
                      return (
                        <td
                          key={`${student.id}-${dateStr}`}
                          className="px-1 py-1.5 text-center"
                        >
                          <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-status-warningSoft text-[11px] font-semibold text-status-warning">
                            Nghỉ
                          </span>
                        </td>
                      )
                    }

                    if (!eligible) {
                      return (
                        <td
                          key={`${student.id}-${dateStr}`}
                          className="px-1 py-1.5 text-center"
                        >
                          <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-surface-canvas text-xs text-ink-muted">
                            —
                          </span>
                        </td>
                      )
                    }

                    return (
                      <td
                        key={`${student.id}-${dateStr}`}
                        className="px-1 py-1.5 text-center"
                      >
                        <button
                          type="button"
                          aria-label={`Điểm danh ${student.fullName} ngày ${dateStr}`}
                          onClick={() =>
                            void toggleStudentAttendance(
                              student.id,
                              dateStr,
                              isRead,
                            )
                          }
                          className={cn(
                            'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 transition-colors',
                            isRead
                              ? 'border-status-success bg-status-success text-white'
                              : 'border-surface-borderStrong bg-white text-transparent hover:border-ocean',
                          )}
                        >
                          <Check className="h-5 w-5" />
                        </button>
                      </td>
                    )
                  })}

                  <td className="border-l border-surface-border px-2 py-2 text-center">
                    <RateBadge rate={weekStats.rate} />
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot>
              <tr className="border-t-2 border-surface-border bg-ocean-tint/60 text-xs font-bold tabular-nums text-ocean-dark">
                <td className="sticky left-0 z-10 border-r border-surface-border bg-ocean-tint px-3 py-2.5">
                  Tổng ({sortedRows.length} SV)
                </td>
                {dailyTotals.map((t, idx) => (
                  <td key={`tot-${idx}`} className="px-1 py-2.5 text-center">
                    {t.total > 0 ? `${t.read}/${t.total}` : '—'}
                  </td>
                ))}
                <td className="border-l border-surface-border px-2 py-2.5 text-center">
                  —
                </td>
              </tr>
            </tfoot>
          </table>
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
    </div>
  )
}
