/**
 * Engine sắp xếp danh sách sinh viên chuẩn Tiếng Việt (Tên gọi, Tuổi, Streak, Tỉ lệ %).
 * Thiết kế Generic để tái sử dụng trên tất cả trang: Sinh viên, Điểm danh, Thống kê.
 */

import type { Student, StudentSortKey } from '@/types/domain'

export interface SortableStudentItem {
  student: Student
  streak?: number
  rate?: number | null
}

/**
 * Tách từ cuối cùng trong họ tên tiếng Việt (Tên gọi chính).
 */
export function extractVietnameseFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/)
  return parts[parts.length - 1] ?? ''
}

/**
 * So sánh 2 họ tên tiếng Việt theo Tên gọi trước, nếu trùng thì so sánh toàn bộ họ tên.
 */
export function compareVietnameseNames(a: string, b: string): number {
  const firstA = extractVietnameseFirstName(a)
  const firstB = extractVietnameseFirstName(b)
  const primary = firstA.localeCompare(firstB, 'vi', { sensitivity: 'base' })
  if (primary !== 0) return primary
  return a.localeCompare(b, 'vi', { sensitivity: 'base' })
}

/**
 * Sắp xếp mảng Generic chứa `student` mà không mutate mảng gốc.
 */
export function sortStudents<T extends SortableStudentItem>(
  items: T[],
  sortKey: StudentSortKey,
): T[] {
  const copy = [...items]

  copy.sort((a, b) => {
    switch (sortKey) {
      case 'name_asc':
        return compareVietnameseNames(a.student.fullName, b.student.fullName)
      case 'name_desc':
        return compareVietnameseNames(b.student.fullName, a.student.fullName)
      case 'age_asc': {
        // Trẻ -> Lớn: birthYear giảm dần
        const diff = b.student.birthYear - a.student.birthYear
        return diff !== 0
          ? diff
          : compareVietnameseNames(a.student.fullName, b.student.fullName)
      }
      case 'age_desc': {
        // Lớn -> Trẻ: birthYear tăng dần
        const diff = a.student.birthYear - b.student.birthYear
        return diff !== 0
          ? diff
          : compareVietnameseNames(a.student.fullName, b.student.fullName)
      }
      case 'streak_desc': {
        const diff = (b.streak ?? 0) - (a.streak ?? 0)
        return diff !== 0
          ? diff
          : compareVietnameseNames(a.student.fullName, b.student.fullName)
      }
      case 'streak_asc': {
        const diff = (a.streak ?? 0) - (b.streak ?? 0)
        return diff !== 0
          ? diff
          : compareVietnameseNames(a.student.fullName, b.student.fullName)
      }
      case 'rate_desc': {
        const rateA = a.rate ?? -1
        const rateB = b.rate ?? -1
        const diff = rateB - rateA
        return diff !== 0
          ? diff
          : compareVietnameseNames(a.student.fullName, b.student.fullName)
      }
      case 'rate_asc': {
        const rateA = a.rate ?? 101
        const rateB = b.rate ?? 101
        const diff = rateA - rateB
        return diff !== 0
          ? diff
          : compareVietnameseNames(a.student.fullName, b.student.fullName)
      }
      default:
        return 0
    }
  })

  return copy
}
