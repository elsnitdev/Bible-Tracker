/**
 * Bộ sinh dữ liệu mẫu tất định (Deterministic Seed Data):
 * - 2 Khu vực, 3 tài khoản Admin (superadmin, adminkv1, adminkv2 / pass: 123456)
 * - 36 Sinh viên có đầy đủ Họ tên, SĐT unique, Năm sinh, Trường học, Ngày tham gia
 * - Lịch sử điểm danh xuyên suốt năm hiện tại để kiểm thử đủ Period, Streak, 3 ngưỡng 50/70/80%, Cảnh báo >= 3 ngày.
 */

import type {
  AdminUser,
  Area,
  AttendanceRecord,
  DatabaseSchema,
  Holiday,
  Student,
} from '@/types/domain'
import {
  addDays,
  formatDateISO,
  getDatesInRange,
  getTodayVN,
  parseDateParts,
} from '@/lib/date'
import { isOffDay } from '@/lib/domain/offDayEngine'

interface RawStudentSeed {
  fullName: string
  birthYear: number
  school: string
  areaId: string
  profile: 'HIGH' | 'GOOD' | 'MID' | 'LOW' | 'ABSENT_ALERT' | 'INACTIVE'
}

const RAW_STUDENTS: RawStudentSeed[] = [
  // Khu vực 1 (18 sinh viên)
  { fullName: 'Nguyễn Minh An', birthYear: 2003, school: 'ĐH Bách Khoa TP.HCM', areaId: 'area-1', profile: 'HIGH' },
  { fullName: 'Trần Thị Bích Ngọc', birthYear: 2004, school: 'ĐH Khoa Học Tự Nhiên', areaId: 'area-1', profile: 'HIGH' },
  { fullName: 'Lê Hoàng Phúc', birthYear: 2002, school: 'ĐH Công Nghệ Thông Tin', areaId: 'area-1', profile: 'HIGH' },
  { fullName: 'Phạm Gia Bảo', birthYear: 2005, school: 'ĐH Bách Khoa TP.HCM', areaId: 'area-1', profile: 'GOOD' },
  { fullName: 'Võ Thị Thanh Hà', birthYear: 2003, school: 'ĐH Kinh Tế - Luật', areaId: 'area-1', profile: 'HIGH' },
  { fullName: 'Đặng Quốc Khánh', birthYear: 2001, school: 'ĐH Quốc Tế', areaId: 'area-1', profile: 'GOOD' },
  { fullName: 'Bùi Thị Lan Anh', birthYear: 2004, school: 'ĐH Khoa Học Xã Hội & NV', areaId: 'area-1', profile: 'MID' },
  { fullName: 'Huỳnh Tấn Phát', birthYear: 2005, school: 'ĐH Nông Lâm TP.HCM', areaId: 'area-1', profile: 'GOOD' },
  { fullName: 'Ngô Thị Thu Thảo', birthYear: 2002, school: 'ĐH Sư Phạm Kỹ Thuật', areaId: 'area-1', profile: 'HIGH' },
  { fullName: 'Đỗ Văn Dũng', birthYear: 2003, school: 'ĐH Công Nghệ Thông Tin', areaId: 'area-1', profile: 'MID' },
  { fullName: 'Trương Mỹ Duyên', birthYear: 2006, school: 'ĐH Khoa Học Tự Nhiên', areaId: 'area-1', profile: 'GOOD' },
  { fullName: 'Lý Quang Huy', birthYear: 2004, school: 'ĐH Bách Khoa TP.HCM', areaId: 'area-1', profile: 'ABSENT_ALERT' },
  { fullName: 'Phan Thị Kim Ngân', birthYear: 2003, school: 'ĐH Kinh Tế - Luật', areaId: 'area-1', profile: 'LOW' },
  { fullName: 'Vũ Đức Mạnh', birthYear: 2000, school: 'ĐH Sư Phạm Kỹ Thuật', areaId: 'area-1', profile: 'HIGH' },
  { fullName: 'Tạ Thị Hồng Nhung', birthYear: 2005, school: 'ĐH Nông Lâm TP.HCM', areaId: 'area-1', profile: 'MID' },
  { fullName: 'Dương Minh Quân', birthYear: 2004, school: 'ĐH Quốc Tế', areaId: 'area-1', profile: 'ABSENT_ALERT' },
  { fullName: 'Mai Thị Tuyết Nhi', birthYear: 2002, school: 'ĐH Khoa Học Xã Hội & NV', areaId: 'area-1', profile: 'GOOD' },
  { fullName: 'Hồ Thanh Tùng', birthYear: 2001, school: 'ĐH Bách Khoa TP.HCM', areaId: 'area-1', profile: 'INACTIVE' },

  // Khu vực 2 (18 sinh viên)
  { fullName: 'Nguyễn Thị Khánh Linh', birthYear: 2003, school: 'ĐH Kinh Tế TP.HCM', areaId: 'area-2', profile: 'HIGH' },
  { fullName: 'Trần Hữu Nghĩa', birthYear: 2002, school: 'ĐH Y Dược TP.HCM', areaId: 'area-2', profile: 'HIGH' },
  { fullName: 'Lê Thị Phương Uyên', birthYear: 2004, school: 'ĐH Ngoại Thương CS2', areaId: 'area-2', profile: 'GOOD' },
  { fullName: 'Phạm Nhật Minh', birthYear: 2005, school: 'ĐH Kiến Trúc TP.HCM', areaId: 'area-2', profile: 'HIGH' },
  { fullName: 'Hoàng Thị Mai Chi', birthYear: 2003, school: 'ĐH Sư Phạm TP.HCM', areaId: 'area-2', profile: 'GOOD' },
  { fullName: 'Võ Thành Công', birthYear: 2001, school: 'ĐH Công Nghiệp TP.HCM', areaId: 'area-2', profile: 'MID' },
  { fullName: 'Đinh Thị Bảo Trâm', birthYear: 2006, school: 'ĐH Mở TP.HCM', areaId: 'area-2', profile: 'HIGH' },
  { fullName: 'Cao Văn Thịnh', birthYear: 2004, school: 'ĐH Giao Thông Vận Tải', areaId: 'area-2', profile: 'MID' },
  { fullName: 'Lâm Thị Ngọc Hân', birthYear: 2002, school: 'ĐH Y Dược TP.HCM', areaId: 'area-2', profile: 'HIGH' },
  { fullName: 'Tô Minh Triết', birthYear: 2003, school: 'ĐH Kinh Tế TP.HCM', areaId: 'area-2', profile: 'ABSENT_ALERT' },
  { fullName: 'Châu Thị Minh Thư', birthYear: 2005, school: 'ĐH Ngoại Thương CS2', areaId: 'area-2', profile: 'GOOD' },
  { fullName: 'Nguyễn Trọng Hiếu', birthYear: 2000, school: 'ĐH Kiến Trúc TP.HCM', areaId: 'area-2', profile: 'LOW' },
  { fullName: 'Trịnh Thị Yến Vy', birthYear: 2004, school: 'ĐH Sư Phạm TP.HCM', areaId: 'area-2', profile: 'GOOD' },
  { fullName: 'Đoàn Gia Huy', birthYear: 2003, school: 'ĐH Công Nghiệp TP.HCM', areaId: 'area-2', profile: 'MID' },
  { fullName: 'Kiều Thị Diễm My', birthYear: 2002, school: 'ĐH Mở TP.HCM', areaId: 'area-2', profile: 'HIGH' },
  { fullName: 'Lương Tuấn Kiệt', birthYear: 2005, school: 'ĐH Tài Chính - Marketing', areaId: 'area-2', profile: 'ABSENT_ALERT' },
  { fullName: 'Quách Thị Thanh Trúc', birthYear: 2004, school: 'ĐH Luật TP.HCM', areaId: 'area-2', profile: 'LOW' },
  { fullName: 'Thái Hoàng Nam', birthYear: 1999, school: 'ĐH Kinh Tế TP.HCM', areaId: 'area-2', profile: 'INACTIVE' },
]

/** Bộ sinh số giả ngẫu nhiên tất định để dữ liệu mẫu ổn định sau mỗi lần reset */
function seededRatio(studentIndex: number, dayIndex: number): number {
  const x = Math.sin((studentIndex + 1) * 127.1 + (dayIndex + 1) * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Tạo bộ dữ liệu mẫu hoàn chỉnh theo năm hiện tại (GMT+7).
 */
export function createSeedDatabase(todayOverride?: string): DatabaseSchema {
  const today = todayOverride ?? getTodayVN()
  const { year } = parseDateParts(today)
  const yearStart = formatDateISO(year, 1, 1)
  const createdAt = `${yearStart}T08:00:00.000Z`

  const areas: Area[] = [
    {
      id: 'area-1',
      name: 'Khu vực 1 — Làng Đại Học',
      description: 'Cụm sinh viên các trường khu vực Thủ Đức & Làng ĐH Quốc Gia',
      isActive: true,
      createdAt,
    },
    {
      id: 'area-2',
      name: 'Khu vực 2 — Nội Thành',
      description: 'Cụm sinh viên các trường khu vực trung tâm TP.HCM',
      isActive: true,
      createdAt,
    },
  ]

  const admins: AdminUser[] = [
    {
      id: 'admin-super',
      username: 'superadmin',
      password: '123456',
      fullName: 'Quản Trị Hệ Thống',
      role: 'SUPER_ADMIN',
      areaId: null,
      isActive: true,
      createdAt,
    },
    {
      id: 'admin-kv1',
      username: 'adminkv1',
      password: '123456',
      fullName: 'Trưởng Nhóm Khu Vực 1',
      role: 'ADMIN',
      areaId: 'area-1',
      isActive: true,
      createdAt,
    },
    {
      id: 'admin-kv2',
      username: 'adminkv2',
      password: '123456',
      fullName: 'Trưởng Nhóm Khu Vực 2',
      role: 'ADMIN',
      areaId: 'area-2',
      isActive: true,
      createdAt,
    },
  ]

  const holidays: Holiday[] = [
    {
      id: 'hol-1',
      holidayDate: formatDateISO(year, 1, 1),
      title: 'Tết Dương Lịch',
      areaId: null,
      createdByAdminId: 'admin-super',
      createdAt,
    },
    {
      id: 'hol-2',
      holidayDate: formatDateISO(year, 4, 30),
      title: 'Nghỉ Lễ 30/04',
      areaId: null,
      createdByAdminId: 'admin-super',
      createdAt,
    },
    {
      id: 'hol-3',
      holidayDate: formatDateISO(year, 5, 1),
      title: 'Quốc Tế Lao Động 01/05',
      areaId: null,
      createdByAdminId: 'admin-super',
      createdAt,
    },
    {
      id: 'hol-4',
      holidayDate: formatDateISO(year, 9, 2),
      title: 'Quốc Khánh 02/09',
      areaId: null,
      createdByAdminId: 'admin-super',
      createdAt,
    },
    {
      id: 'hol-5',
      holidayDate: formatDateISO(year, 7, 15),
      title: 'Trại Hè Khu Vực 1',
      areaId: 'area-1',
      createdByAdminId: 'admin-kv1',
      createdAt,
    },
  ]

  const inactiveCutoff = addDays(today, -25)

  const students: Student[] = RAW_STUDENTS.map((item, idx) => {
    const seq = String(idx + 1).padStart(2, '0')
    const isInactive = item.profile === 'INACTIVE'
    const joinDate =
      idx % 9 === 5 && formatDateISO(year, 2, 10) <= today
        ? formatDateISO(year, 2, 10)
        : yearStart

    return {
      id: `stu-${seq}`,
      fullName: item.fullName,
      phone: `09010000${seq}`,
      birthYear: item.birthYear,
      school: item.school,
      areaId: item.areaId,
      joinDate,
      isActive: !isInactive,
      inactiveDate: isInactive
        ? inactiveCutoff >= joinDate
          ? inactiveCutoff
          : today
        : null,
      note: isInactive ? 'Tạm nghỉ đi thực tập xa' : undefined,
      createdAt,
    }
  })

  const allDates = getDatesInRange(yearStart, today)
  const attendance: AttendanceRecord[] = []
  const recentCutoff = addDays(today, -6)

  students.forEach((student, sIdx) => {
    const raw = RAW_STUDENTS[sIdx]
    const adminId = student.areaId === 'area-1' ? 'admin-kv1' : 'admin-kv2'
    const probMap: Record<RawStudentSeed['profile'], number> = {
      HIGH: 0.9,
      GOOD: 0.76,
      MID: 0.58,
      LOW: 0.35,
      ABSENT_ALERT: 0.68,
      INACTIVE: 0.75,
    }
    const prob = probMap[raw.profile]

    allDates.forEach((dateStr, dIdx) => {
      if (dateStr < student.joinDate) return
      if (
        !student.isActive &&
        student.inactiveDate &&
        dateStr > student.inactiveDate
      ) {
        return
      }
      if (isOffDay(dateStr, student.areaId, holidays)) return

      let isRead = seededRatio(sIdx, dIdx) < prob

      // Sinh viên thuộc nhóm ABSENT_ALERT vắng toàn bộ 5-6 ngày gần nhất
      if (raw.profile === 'ABSENT_ALERT' && dateStr >= recentCutoff) {
        isRead = false
      }

      // Sinh viên HIGH đầu tiên luôn có chuỗi streak đẹp gần đây
      if (raw.profile === 'HIGH' && sIdx % 3 === 0 && dateStr >= addDays(today, -12)) {
        isRead = dateStr === today ? sIdx % 2 === 0 : true
      }

      attendance.push({
        id: `att-${student.id}-${dateStr}`,
        studentId: student.id,
        readingDate: dateStr,
        isRead,
        updatedByAdminId: adminId,
        updatedAt: `${dateStr}T14:00:00.000Z`,
      })
    })
  })

  return {
    areas,
    admins,
    students,
    attendance,
    holidays,
  }
}

export const SAMPLE_STUDENT_PHONES = [
  { phone: '0901000001', label: '0901000001 (Minh An)' },
  { phone: '0901000004', label: '0901000004 (Gia Bảo)' },
  { phone: '0901000012', label: '0901000012 (Quang Huy)' },
] as const
