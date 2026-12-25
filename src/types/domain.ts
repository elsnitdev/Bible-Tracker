/**
 * Toàn bộ Domain Types cho hệ thống Điểm Danh Đọc Kinh Thánh Hằng Ngày.
 * Nguồn sự thật duy nhất (Single Source of Truth) cho tất cả các tầng.
 */

export type Role = 'SUPER_ADMIN' | 'ADMIN'

export interface Area {
  id: string
  name: string
  description: string
  isActive: boolean
  createdAt: string
}

export interface AdminUser {
  id: string
  username: string
  password: string // Hash khi nối Backend thật
  fullName: string
  role: Role
  areaId: string | null
  isActive: boolean
  createdAt: string
}

export interface AuthSession {
  adminId: string
  username: string
  fullName: string
  role: Role
  areaId: string | null
}

export interface Student {
  id: string
  fullName: string
  phone: string // Chỉ dùng cho sinh viên tra cứu, KHÔNG hiển thị trong danh sách quản trị
  birthYear: number // 1980..2015 — dùng hiển thị & sắp xếp theo Tuổi
  school: string // Trường đang theo học — hiển thị cùng Tên & Năm sinh
  areaId: string
  joinDate: string // YYYY-MM-DD (GMT+7) — mẫu số % tính từ ngày này
  isActive: boolean
  inactiveDate: string | null // YYYY-MM-DD — soft deactivate, bảo toàn lịch sử thống kê cũ
  note?: string
  createdAt: string
}

export interface AttendanceRecord {
  id: string
  studentId: string
  readingDate: string // YYYY-MM-DD (GMT+7). Ràng buộc UNIQUE(studentId, readingDate)
  isRead: boolean
  updatedByAdminId: string
  updatedAt: string
}

export interface Holiday {
  id: string
  holidayDate: string // YYYY-MM-DD
  title: string
  areaId: string | null // null = toàn hệ thống; có giá trị = riêng khu vực đó
  createdByAdminId: string
  createdAt: string
}

export interface MonthWeek {
  weekNumber: number // 1, 2, 3, 4, (5), (6)
  label: string // "Tuần 1"
  dateRangeLabel: string // "01/12 – 06/12"
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  days: string[] // Toàn bộ các ngày trong tháng thuộc tuần này
  activeDays: string[] // Chỉ Thứ 2 – Thứ 7
  calendarSlots: (string | null)[] // Luôn dài 7 phần tử: [T2, T3, T4, T5, T6, T7, CN]
}

export interface DatabaseSchema {
  areas: Area[]
  admins: AdminUser[]
  students: Student[]
  attendance: AttendanceRecord[]
  holidays: Holiday[]
}

/** Bản đồ tra cứu điểm danh O(1) theo khóa `${studentId}_${readingDate}` */
export type AttendanceMap = Record<string, AttendanceRecord>

export interface StudentPeriodStats {
  student: Student
  validDaysCount: number
  readDaysCount: number
  missedDaysCount: number
  rate: number | null // 1 chữ số thập phân, null nếu validDaysCount === 0
}

export interface StudentStreaks {
  currentStreak: number
  bestStreak: number
}

export type ThresholdLevel = 50 | 70 | 80
export type ThresholdSelection = 'ALL' | ThresholdLevel

export interface ThresholdBucket {
  threshold: ThresholdLevel
  count: number
  percentage: number
}

export interface PeriodThresholdStats {
  eligibleTotal: number
  buckets: Record<ThresholdLevel, ThresholdBucket>
}

export type StudentSortKey =
  | 'name_asc'
  | 'name_desc'
  | 'age_asc'
  | 'age_desc'
  | 'streak_desc'
  | 'streak_asc'
  | 'rate_desc'
  | 'rate_asc'

export type StudentStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE'
export type AttendanceDayFilter = 'ALL' | 'UNREAD' | 'READ'

export interface PeriodRange {
  year: number
  fromMonth: number // 1..12
  toMonth: number // 1..12
}
