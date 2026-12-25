'use client'

/**
 * Trang Điểm Danh (/admin/attendance):
 * - Chọn Tháng/Năm & Tuần (Tuần X · Tháng Y)
 * - 2 chế độ: Theo Ngày (AttendanceDayView) và Bảng Tuần T2–T7 (AttendanceWeekMatrix).
 */

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Grid3X3, ListChecks } from 'lucide-react'
import { AttendanceDayView } from '@/components/attendance/AttendanceDayView'
import { AttendanceWeekMatrix } from '@/components/attendance/AttendanceWeekMatrix'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApp } from '@/context/AppContext'
import {
  findWeekNumberForDate,
  getWeeksOfMonth,
  parseDateParts,
} from '@/lib/date'

export default function AttendancePage() {
  const { db, scopedStudents, today, session, effectiveAreaId } = useApp()
  const todayParts = useMemo(() => parseDateParts(today), [today])

  const [year, setYear] = useState(todayParts.year)
  const [month, setMonth] = useState(todayParts.month)

  const weeks = useMemo(() => getWeeksOfMonth(year, month), [year, month])

  const initialWeekNum = useMemo(
    () => findWeekNumberForDate(getWeeksOfMonth(todayParts.year, todayParts.month), today),
    [todayParts.year, todayParts.month, today],
  )
  const [weekNumber, setWeekNumber] = useState(initialWeekNum)

  const activeWeek = useMemo(
    () => weeks.find((w) => w.weekNumber === weekNumber) ?? weeks[0],
    [weeks, weekNumber],
  )

  const defaultDayForWeek = (w: typeof activeWeek) => {
    if (w.activeDays.includes(today)) return today
    return w.activeDays[0] ?? w.startDate
  }

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    activeWeek.activeDays.includes(today) ? today : activeWeek.activeDays[0] ?? today,
  )

  const areaNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const a of db.areas) map[a.id] = a.name
    return map
  }, [db.areas])

  const goPrevWeek = () => {
    if (weekNumber > 1) {
      const nextNum = weekNumber - 1
      const nextW = weeks.find((w) => w.weekNumber === nextNum) ?? weeks[0]
      setWeekNumber(nextNum)
      setSelectedDate(defaultDayForWeek(nextW))
      return
    }
    const prevMonth = month === 1 ? 12 : month - 1
    const prevYear = month === 1 ? year - 1 : year
    const prevWeeks = getWeeksOfMonth(prevYear, prevMonth)
    const lastWeek = prevWeeks[prevWeeks.length - 1]
    setYear(prevYear)
    setMonth(prevMonth)
    setWeekNumber(lastWeek.weekNumber)
    setSelectedDate(defaultDayForWeek(lastWeek))
  }

  const goNextWeek = () => {
    if (weekNumber < weeks.length) {
      const nextNum = weekNumber + 1
      const nextW = weeks.find((w) => w.weekNumber === nextNum) ?? weeks[0]
      setWeekNumber(nextNum)
      setSelectedDate(defaultDayForWeek(nextW))
      return
    }
    const nextMonth = month === 12 ? 1 : month + 1
    const nextYear = month === 12 ? year + 1 : year
    const nextWeeks = getWeeksOfMonth(nextYear, nextMonth)
    const firstWeek = nextWeeks[0]
    setYear(nextYear)
    setMonth(nextMonth)
    setWeekNumber(firstWeek.weekNumber)
    setSelectedDate(defaultDayForWeek(firstWeek))
  }

  const goToday = () => {
    const currentWeeks = getWeeksOfMonth(todayParts.year, todayParts.month)
    const wn = findWeekNumberForDate(currentWeeks, today)
    setYear(todayParts.year)
    setMonth(todayParts.month)
    setWeekNumber(wn)
    const found = currentWeeks.find((w) => w.weekNumber === wn) ?? currentWeeks[0]
    setSelectedDate(defaultDayForWeek(found))
  }

  const showAreaName = session?.role === 'SUPER_ADMIN' && effectiveAreaId === null

  return (
    <div className="space-y-4">
      {/* Tiêu đề & Thanh chọn Tuần / Tháng */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">Điểm Danh Hằng Ngày</h1>
          <p className="text-xs text-ink-secondary">
            Ưu tiên theo chuỗi đọc liên tiếp · Chạm nhanh 1 lần để cập nhật
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-white p-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goPrevWeek}
            aria-label="Tuần trước"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>

          <button
            type="button"
            onClick={goToday}
            className="min-h-[44px] flex-1 px-2 text-center"
            title="Quay về tuần hiện tại"
          >
            <p className="text-sm font-bold tabular-nums text-ink-primary">
              {activeWeek.label} · Tháng {month}/{year}
            </p>
            <p className="text-xs tabular-nums text-ink-muted">
              {activeWeek.dateRangeLabel}
            </p>
          </button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goNextWeek}
            aria-label="Tuần sau"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* 2 Chế độ: Theo Ngày & Bảng Tuần */}
      <Tabs defaultValue="day">
        <TabsList>
          <TabsTrigger value="day">
            <ListChecks className="h-4 w-4" />
            <span>Theo Ngày</span>
          </TabsTrigger>
          <TabsTrigger value="week">
            <Grid3X3 className="h-4 w-4" />
            <span>Bảng Tuần (T2–T7)</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="day">
          <AttendanceDayView
            week={activeWeek}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            students={scopedStudents}
            areaNameMap={areaNameMap}
            showAreaName={showAreaName}
          />
        </TabsContent>

        <TabsContent value="week">
          <AttendanceWeekMatrix
            week={activeWeek}
            students={scopedStudents}
            areaNameMap={areaNameMap}
            showAreaName={showAreaName}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
