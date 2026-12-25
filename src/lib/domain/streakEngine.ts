/**
 * Engine tính chuỗi đọc liên tiếp (Current Streak, Best Streak) và số ngày vắng liên tiếp.
 * Đảm bảo ngày nghỉ (Chủ Nhật & Holiday) không làm đứt chuỗi và không tụt chuỗi khi hôm nay chưa điểm danh.
 */

import type {
  AttendanceMap,
  Holiday,
  Student,
  StudentStreaks,
} from '@/types/domain'
import {
  buildAttendanceKey,
  getValidDays,
} from '@/lib/domain/statsEngine'

/**
 * Tính Current Streak (thông minh) và Best Streak trên toàn bộ ValidDays từ `joinDate` đến `today`.
 * - Nếu ngày hợp lệ cuối cùng là `today` và hôm nay chưa điểm danh, bỏ qua `today` để giữ nguyên chuỗi.
 */
export function calculateStudentStreaks(
  student: Student,
  attendanceMap: AttendanceMap,
  today: string,
  holidays: Holiday[],
): StudentStreaks {
  const validDays = getValidDays(
    student,
    student.joinDate,
    today,
    today,
    holidays,
  )
  if (validDays.length === 0) {
    return { currentStreak: 0, bestStreak: 0 }
  }

  let bestStreak = 0
  let running = 0

  for (const dateStr of validDays) {
    const isRead =
      attendanceMap[buildAttendanceKey(student.id, dateStr)]?.isRead === true
    if (isRead) {
      running += 1
      if (running > bestStreak) bestStreak = running
    } else {
      running = 0
    }
  }

  let endIdx = validDays.length - 1
  if (
    validDays[endIdx] === today &&
    attendanceMap[buildAttendanceKey(student.id, today)]?.isRead !== true
  ) {
    endIdx -= 1
  }

  let currentStreak = 0
  for (let i = endIdx; i >= 0; i -= 1) {
    const isRead =
      attendanceMap[buildAttendanceKey(student.id, validDays[i])]?.isRead ===
      true
    if (isRead) {
      currentStreak += 1
    } else {
      break
    }
  }

  return { currentStreak, bestStreak }
}

/**
 * Tính số ngày hợp lệ liên tiếp gần nhất chưa đọc (phục vụ cảnh báo `>= 3` ngày cần khích lệ).
 * - Chỉ áp dụng cho sinh viên đang hoạt động (`isActive === true`).
 * - Nếu hôm nay đã đọc -> 0. Ngược lại bỏ qua `today` và đếm ngược ngày hợp lệ chưa đọc.
 */
export function calculateConsecutiveMissedDays(
  student: Student,
  attendanceMap: AttendanceMap,
  today: string,
  holidays: Holiday[],
): number {
  if (!student.isActive) return 0

  if (attendanceMap[buildAttendanceKey(student.id, today)]?.isRead === true) {
    return 0
  }

  const validDays = getValidDays(
    student,
    student.joinDate,
    today,
    today,
    holidays,
  )
  if (validDays.length === 0) return 0

  let endIdx = validDays.length - 1
  if (validDays[endIdx] === today) {
    endIdx -= 1
  }

  let missed = 0
  for (let i = endIdx; i >= 0; i -= 1) {
    const isRead =
      attendanceMap[buildAttendanceKey(student.id, validDays[i])]?.isRead ===
      true
    if (!isRead) {
      missed += 1
    } else {
      break
    }
  }

  return missed
}
