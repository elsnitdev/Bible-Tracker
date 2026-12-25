/**
 * Tiện ích sinh lịch tháng và chia Tuần thực tế (Thứ 2 – Chủ Nhật) trong tháng.
 * Dùng chung cho Cổng Sinh viên, Trang Điểm danh và Trang Thống kê.
 */

import type { MonthWeek } from '@/types/domain'
import {
  addDays,
  formatDateISO,
  formatShortDateVN,
  getDayOfWeek,
} from '@/lib/date/timezone'

/**
 * Trả về số ngày của tháng (1..12) trong năm tương ứng.
 */
export function getDaysCountInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0, 12, 0, 0)).getUTCDate()
}

/**
 * Trả về toàn bộ chuỗi ngày `YYYY-MM-DD` thuộc một tháng.
 */
export function getDaysInMonth(year: number, month: number): string[] {
  const total = getDaysCountInMonth(year, month)
  const result: string[] = []
  for (let day = 1; day <= total; day += 1) {
    result.push(formatDateISO(year, month, day))
  }
  return result
}

/**
 * Trả về ngày đầu và ngày cuối của một tháng.
 */
export function getMonthDateBounds(
  year: number,
  month: number,
): { startDate: string; endDate: string } {
  const total = getDaysCountInMonth(year, month)
  return {
    startDate: formatDateISO(year, month, 1),
    endDate: formatDateISO(year, month, total),
  }
}

/**
 * Trả về ngày đầu và ngày cuối của khoảng `fromMonth..toMonth` trong cùng năm.
 */
export function getPeriodDateBounds(
  year: number,
  fromMonth: number,
  toMonth: number,
): { startDate: string; endDate: string } {
  const startMonth = Math.min(fromMonth, toMonth)
  const endMonth = Math.max(fromMonth, toMonth)
  return {
    startDate: formatDateISO(year, startMonth, 1),
    endDate: formatDateISO(year, endMonth, getDaysCountInMonth(year, endMonth)),
  }
}

/**
 * Sinh danh sách liên tiếp các ngày `YYYY-MM-DD` từ `startDate` đến `endDate` (bao gồm 2 đầu).
 */
export function getDatesInRange(startDate: string, endDate: string): string[] {
  if (startDate > endDate) return []
  const result: string[] = []
  let cursor = startDate
  while (cursor <= endDate) {
    result.push(cursor)
    cursor = addDays(cursor, 1)
  }
  return result
}

/**
 * Chia tháng thành các tuần lịch thực tế theo quy tắc Thứ 2 – Chủ Nhật.
 * Mỗi phần tử `MonthWeek` luôn có `calendarSlots` dài đúng 7 ô: [T2, T3, T4, T5, T6, T7, CN].
 */
export function getWeeksOfMonth(year: number, month: number): MonthWeek[] {
  const allDays = getDaysInMonth(year, month)
  const weeks: MonthWeek[] = []
  let currentSlots: (string | null)[] = [null, null, null, null, null, null, null]

  const flushWeek = () => {
    const days = currentSlots.filter((d): d is string => d !== null)
    if (days.length === 0) return
    const weekNumber = weeks.length + 1
    const startDate = days[0]
    const endDate = days[days.length - 1]
    const activeDays = currentSlots
      .slice(0, 6)
      .filter((d): d is string => d !== null)

    weeks.push({
      weekNumber,
      label: `Tuần ${weekNumber}`,
      dateRangeLabel: `${formatShortDateVN(startDate)} – ${formatShortDateVN(endDate)}`,
      startDate,
      endDate,
      days,
      activeDays,
      calendarSlots: [...currentSlots],
    })
    currentSlots = [null, null, null, null, null, null, null]
  }

  for (const dateStr of allDays) {
    const dow = getDayOfWeek(dateStr) // 0=CN, 1=T2..6=T7
    const slotIndex = dow === 0 ? 6 : dow - 1 // 0=T2..5=T7, 6=CN
    currentSlots[slotIndex] = dateStr
    if (slotIndex === 6) {
      flushWeek()
    }
  }
  flushWeek()

  return weeks
}

/**
 * Tìm số thứ tự tuần (`weekNumber`) chứa ngày `targetDate` trong tháng tương ứng.
 */
export function findWeekNumberForDate(
  weeks: MonthWeek[],
  targetDate: string,
): number {
  const found = weeks.find((w) => w.days.includes(targetDate))
  return found ? found.weekNumber : 1
}
