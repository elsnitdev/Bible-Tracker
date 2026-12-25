/**
 * Tiện ích xử lý ngày tháng thuần (Pure Functions) chuẩn múi giờ Việt Nam (GMT+7).
 * Mọi phép toán cộng/trừ ngày và xác định thứ đều dùng Date.UTC(y, m - 1, d, 12, 0, 0)
 * để tuyệt đối không bị lệch ngày do DST hoặc timezone trình duyệt.
 */

import { VIETNAM_TIMEZONE } from '@/config/constants'

export interface DateParts {
  year: number
  month: number // 1..12
  day: number // 1..31
}

/**
 * Lấy chuỗi ngày hiện tại `YYYY-MM-DD` theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).
 */
export function getTodayVN(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: VIETNAM_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return formatter.format(now)
}

/**
 * Tách chuỗi `YYYY-MM-DD` thành năm, tháng (1..12), ngày (1..31).
 */
export function parseDateParts(dateStr: string): DateParts {
  const [y, m, d] = dateStr.split('-').map(Number)
  return { year: y, month: m, day: d }
}

/**
 * Định dạng năm, tháng, ngày thành chuỗi `YYYY-MM-DD`.
 */
export function formatDateISO(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0')
  const m = String(month).padStart(2, '0')
  const d = String(day).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Chuyển `YYYY-MM-DD` sang đối tượng Date tại 12:00 UTC để tính toán an toàn múi giờ.
 */
export function toUtcNoon(dateStr: string): Date {
  const { year, month, day } = parseDateParts(dateStr)
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0))
}

/**
 * Cộng hoặc trừ `deltaDays` ngày từ chuỗi `YYYY-MM-DD`.
 */
export function addDays(dateStr: string, deltaDays: number): string {
  const dt = toUtcNoon(dateStr)
  dt.setUTCDate(dt.getUTCDate() + deltaDays)
  return formatDateISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

/**
 * Trả về thứ trong tuần: 0 = Chủ Nhật, 1 = Thứ 2, ..., 6 = Thứ 7.
 */
export function getDayOfWeek(dateStr: string): number {
  return toUtcNoon(dateStr).getUTCDay()
}

/**
 * Trả về nhãn thứ ngắn gọn tiếng Việt (`CN`, `T2`..`T7`).
 */
export function getWeekdayLabelVN(dateStr: string): string {
  const map = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const
  return map[getDayOfWeek(dateStr)]
}

/**
 * Định dạng `YYYY-MM-DD` sang `DD/MM/YYYY`.
 */
export function formatDateVN(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr)
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}

/**
 * Định dạng `YYYY-MM-DD` sang `DD/MM`.
 */
export function formatShortDateVN(dateStr: string): string {
  const { month, day } = parseDateParts(dateStr)
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`
}

/**
 * So sánh 2 chuỗi `YYYY-MM-DD`, trả về ngày lớn hơn.
 */
export function maxDate(a: string, b: string): string {
  return a >= b ? a : b
}

/**
 * So sánh 2 chuỗi `YYYY-MM-DD`, trả về ngày nhỏ hơn.
 */
export function minDate(a: string, b: string): string {
  return a <= b ? a : b
}
