/**
 * Engine xác định ngày nghỉ (OffDay): Chủ Nhật cố định + Ngày nghỉ lễ tùy chỉnh (Holiday).
 * Ngày nghỉ không tính vào mẫu số tỉ lệ (%) và không làm đứt chuỗi đọc (Streak).
 */

import type { Holiday } from '@/types/domain'
import { getDayOfWeek } from '@/lib/date/timezone'

/**
 * Kiểm tra chuỗi ngày `YYYY-MM-DD` có phải Chủ Nhật không.
 */
export function isSunday(dateStr: string): boolean {
  return getDayOfWeek(dateStr) === 0
}

/**
 * Tìm bản ghi Holiday áp dụng cho ngày `dateStr` tại khu vực `areaId`.
 * Ưu tiên trả về ngày nghỉ toàn hệ thống (`areaId === null`) hoặc riêng khu vực `areaId`.
 */
export function getHolidayForDate(
  dateStr: string,
  areaId: string | null,
  holidays: Holiday[],
): Holiday | null {
  const systemHoliday = holidays.find(
    (h) => h.holidayDate === dateStr && h.areaId === null,
  )
  if (systemHoliday) return systemHoliday
  if (!areaId) return null
  return (
    holidays.find((h) => h.holidayDate === dateStr && h.areaId === areaId) ??
    null
  )
}

/**
 * Kiểm tra ngày `dateStr` có phải ngày nghỉ (Chủ Nhật hoặc Holiday) với khu vực `areaId` không.
 */
export function isOffDay(
  dateStr: string,
  areaId: string | null,
  holidays: Holiday[],
): boolean {
  return isSunday(dateStr) || getHolidayForDate(dateStr, areaId, holidays) !== null
}
