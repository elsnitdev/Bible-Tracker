/**
 * Engine tính tập ngày hợp lệ (ValidDays) và tỉ lệ đọc (%) cho sinh viên.
 * Nguồn sự thật duy nhất (Single Source of Truth) cho mọi màn hình thống kê, điểm danh và tra cứu.
 */

import type {
  AttendanceMap,
  AttendanceRecord,
  Holiday,
  Student,
  StudentPeriodStats,
} from '@/types/domain'
import { getDatesInRange, maxDate, minDate } from '@/lib/date'
import { isOffDay } from '@/lib/domain/offDayEngine'

/**
 * Tạo khóa tra cứu O(1) cho AttendanceMap từ cặp (studentId, readingDate).
 */
export function buildAttendanceKey(
  studentId: string,
  readingDate: string,
): string {
  return `${studentId}_${readingDate}`
}

/**
 * Chuyển danh sách AttendanceRecord thành AttendanceMap để tra cứu nhanh O(1).
 */
export function buildAttendanceMap(records: AttendanceRecord[]): AttendanceMap {
  const map: AttendanceMap = {}
  for (const record of records) {
    map[buildAttendanceKey(record.studentId, record.readingDate)] = record
  }
  return map
}

/**
 * Kiểm tra một sinh viên có thuộc diện điểm danh vào ngày `dateStr` không.
 */
export function isStudentEligibleOnDate(
  student: Student,
  dateStr: string,
  today: string,
  holidays: Holiday[],
): boolean {
  if (dateStr > today) return false
  if (dateStr < student.joinDate) return false
  if (!student.isActive && student.inactiveDate && dateStr > student.inactiveDate) {
    return false
  }
  return !isOffDay(dateStr, student.areaId, holidays)
}

/**
 * Tính danh sách các ngày hợp lệ (`ValidDays`) của sinh viên `student` trong khoảng `[startDate, endDate]`.
 * Quy tắc:
 * - effectiveStart = max(startDate, student.joinDate)
 * - effectiveEnd = min(endDate, today, isActive ? today : (inactiveDate || today))
 * - Loại bỏ toàn bộ ngày nghỉ (Chủ Nhật và Holiday áp dụng cho khu vực).
 */
export function getValidDays(
  student: Student,
  startDate: string,
  endDate: string,
  today: string,
  holidays: Holiday[],
): string[] {
  const effectiveStart = maxDate(startDate, student.joinDate)
  const activeCap = student.isActive
    ? today
    : student.inactiveDate || today
  const effectiveEnd = minDate(minDate(endDate, today), activeCap)

  if (effectiveStart > effectiveEnd) return []

  return getDatesInRange(effectiveStart, effectiveEnd).filter(
    (d) => !isOffDay(d, student.areaId, holidays),
  )
}

/**
 * Tính tỉ lệ đọc Kinh Thánh (%) và số ngày đọc/chưa đọc của 1 sinh viên trong khoảng `[startDate, endDate]`.
 * Tỉ lệ được làm tròn 1 chữ số thập phân; trả về `null` nếu `validDaysCount === 0`.
 */
export function calculateStudentPeriodStats(
  student: Student,
  startDate: string,
  endDate: string,
  today: string,
  attendanceMap: AttendanceMap,
  holidays: Holiday[],
): StudentPeriodStats {
  const validDays = getValidDays(student, startDate, endDate, today, holidays)
  let readDaysCount = 0

  for (const dateStr of validDays) {
    const rec = attendanceMap[buildAttendanceKey(student.id, dateStr)]
    if (rec?.isRead) {
      readDaysCount += 1
    }
  }

  const validDaysCount = validDays.length
  const missedDaysCount = validDaysCount - readDaysCount
  const rate =
    validDaysCount > 0
      ? Math.round((readDaysCount / validDaysCount) * 1000) / 10
      : null

  return {
    student,
    validDaysCount,
    readDaysCount,
    missedDaysCount,
    rate,
  }
}
