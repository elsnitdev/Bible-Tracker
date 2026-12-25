import { describe, expect, it } from 'vitest'
import {
  getWeeksOfMonth,
  isValidVietnamPhone,
  normalizePhone,
} from '@/lib/date'
import {
  buildAttendanceMap,
  calculateConsecutiveMissedDays,
  calculatePeriodThresholds,
  calculateStudentPeriodStats,
  calculateStudentStreaks,
  isOffDay,
  sortStudents,
} from '@/lib/domain'
import { buildCsvContent } from '@/lib/export/csvExporter'
import type { AttendanceRecord, Holiday, Student } from '@/types/domain'

const SAMPLE_STUDENT: Student = {
  id: 's1',
  fullName: 'Nguyễn Minh An',
  phone: '0901000001',
  birthYear: 2003,
  school: 'ĐH Bách Khoa',
  areaId: 'area-1',
  joinDate: '2026-05-01',
  isActive: true,
  inactiveDate: null,
  createdAt: '2026-05-01T00:00:00Z',
}

const SAMPLE_HOLIDAYS: Holiday[] = [
  {
    id: 'h1',
    holidayDate: '2026-05-04', // Thứ 2
    title: 'Nghỉ lễ toàn hệ thống',
    areaId: null,
    createdByAdminId: 'admin-super',
    createdAt: '2026-05-01T00:00:00Z',
  },
  {
    id: 'h2',
    holidayDate: '2026-05-06', // Thứ 4
    title: 'Trại khu vực 2',
    areaId: 'area-2',
    createdByAdminId: 'admin-kv2',
    createdAt: '2026-05-01T00:00:00Z',
  },
]

function makeAttendance(datesRead: string[], studentId = 's1'): AttendanceRecord[] {
  return datesRead.map((d) => ({
    id: `att-${studentId}-${d}`,
    studentId,
    readingDate: d,
    isRead: true,
    updatedByAdminId: 'admin-1',
    updatedAt: `${d}T12:00:00Z`,
  }))
}

describe('Phone normalization', () => {
  it('chuẩn hóa +84, 84, khoảng trắng, dấu gạch về 0...', () => {
    expect(normalizePhone('+84 901-234.567')).toBe('0901234567')
    expect(normalizePhone('84901234567')).toBe('0901234567')
    expect(normalizePhone(' 090 123 4567 ')).toBe('0901234567')
    expect(isValidVietnamPhone('+84 901 234 567')).toBe(true)
    expect(isValidVietnamPhone('12345')).toBe(false)
  })
})

describe('Calendar weeks (T2 – CN)', () => {
  it('chia tuần thực tế T2–CN và calendarSlots luôn dài 7', () => {
    const weeks = getWeeksOfMonth(2026, 5) // 01/05/2026 là Thứ 6
    expect(weeks.length).toBeGreaterThanOrEqual(5)
    for (const w of weeks) {
      expect(w.calendarSlots).toHaveLength(7)
    }
    // Tuần 1 của Tháng 5/2026: T6 (01/05), T7 (02/05), CN (03/05)
    expect(weeks[0].calendarSlots[4]).toBe('2026-05-01')
    expect(weeks[0].calendarSlots[5]).toBe('2026-05-02')
    expect(weeks[0].calendarSlots[6]).toBe('2026-05-03')
    expect(weeks[0].activeDays).toEqual(['2026-05-01', '2026-05-02'])
  })
})

describe('OffDay, Stats & Smart Streak engines', () => {
  it('Chủ Nhật và Holiday không tính mẫu số và không làm đứt Streak', () => {
    // 2026-05-01 (T6), 02 (T7), 03 (CN-nghỉ), 04 (T2-lễ hệ thống), 05 (T3), 06 (T4 - chỉ area-2 nghỉ)
    expect(isOffDay('2026-05-03', 'area-1', SAMPLE_HOLIDAYS)).toBe(true)
    expect(isOffDay('2026-05-04', 'area-1', SAMPLE_HOLIDAYS)).toBe(true)
    expect(isOffDay('2026-05-06', 'area-1', SAMPLE_HOLIDAYS)).toBe(false)
    expect(isOffDay('2026-05-06', 'area-2', SAMPLE_HOLIDAYS)).toBe(true)

    const attMap = buildAttendanceMap(
      makeAttendance(['2026-05-01', '2026-05-02', '2026-05-05']),
    )

    // today = 2026-05-06 (hôm nay chưa điểm danh -> smart streak giữ nguyên 3 ngày!)
    const streaks = calculateStudentStreaks(
      SAMPLE_STUDENT,
      attMap,
      '2026-05-06',
      SAMPLE_HOLIDAYS,
    )
    expect(streaks.currentStreak).toBe(3)
    expect(streaks.bestStreak).toBe(3)

    // Period 01/05..06/05 có 4 ngày hợp lệ (01, 02, 05, 06), đọc 3 -> 75.0%
    const stats = calculateStudentPeriodStats(
      SAMPLE_STUDENT,
      '2026-05-01',
      '2026-05-06',
      '2026-05-06',
      attMap,
      SAMPLE_HOLIDAYS,
    )
    expect(stats.validDaysCount).toBe(4)
    expect(stats.readDaysCount).toBe(3)
    expect(stats.rate).toBe(75)
  })

  it('cảnh báo vắng >= 3 ngày liên tiếp bỏ qua today chưa điểm danh', () => {
    const attMap = buildAttendanceMap(makeAttendance(['2026-05-01']))
    // Valid days tới 2026-05-08 (T6): 01(đọc), 02(vắng), 05(vắng), 06(vắng), 07(vắng), 08(today-bỏ qua) -> 4 ngày vắng liên tiếp
    const missed = calculateConsecutiveMissedDays(
      SAMPLE_STUDENT,
      attMap,
      '2026-05-08',
      SAMPLE_HOLIDAYS,
    )
    expect(missed).toBe(4)

    // Nếu hôm nay đã đọc -> 0
    const attWithToday = buildAttendanceMap(
      makeAttendance(['2026-05-01', '2026-05-08']),
    )
    expect(
      calculateConsecutiveMissedDays(
        SAMPLE_STUDENT,
        attWithToday,
        '2026-05-08',
        SAMPLE_HOLIDAYS,
      ),
    ).toBe(0)
  })
})

describe('Thresholds, Vietnamese Sorting & CSV BOM', () => {
  it('tính đúng 3 ngưỡng >=50%, >=70%, >=80%', () => {
    const result = calculatePeriodThresholds([
      { student: SAMPLE_STUDENT, validDaysCount: 10, readDaysCount: 9, missedDaysCount: 1, rate: 90 },
      { student: SAMPLE_STUDENT, validDaysCount: 10, readDaysCount: 7, missedDaysCount: 3, rate: 70 },
      { student: SAMPLE_STUDENT, validDaysCount: 10, readDaysCount: 5, missedDaysCount: 5, rate: 50 },
      { student: SAMPLE_STUDENT, validDaysCount: 10, readDaysCount: 3, missedDaysCount: 7, rate: 30 },
      { student: SAMPLE_STUDENT, validDaysCount: 0, readDaysCount: 0, missedDaysCount: 0, rate: null },
    ])
    expect(result.eligibleTotal).toBe(4)
    expect(result.buckets[50]).toEqual({ threshold: 50, count: 3, percentage: 75 })
    expect(result.buckets[70]).toEqual({ threshold: 70, count: 2, percentage: 50 })
    expect(result.buckets[80]).toEqual({ threshold: 80, count: 1, percentage: 25 })
  })

  it('sắp xếp đúng theo Tên gọi Tiếng Việt và Tuổi', () => {
    const sA = { student: { ...SAMPLE_STUDENT, id: '1', fullName: 'Trần Văn Bình', birthYear: 2002 } }
    const sB = { student: { ...SAMPLE_STUDENT, id: '2', fullName: 'Lê Thị An', birthYear: 2005 } }
    const sC = { student: { ...SAMPLE_STUDENT, id: '3', fullName: 'Nguyễn Minh Dũng', birthYear: 2000 } }

    const byName = sortStudents([sA, sB, sC], 'name_asc')
    expect(byName.map((x) => x.student.id)).toEqual(['2', '1', '3'])

    const byAgeYoungFirst = sortStudents([sA, sB, sC], 'age_asc')
    expect(byAgeYoungFirst.map((x) => x.student.birthYear)).toEqual([2005, 2002, 2000])
  })

  it('xuất CSV có tiền tố UTF-8 BOM', () => {
    const csv = buildCsvContent(['Họ tên', 'Trường'], [['Nguyễn An', 'ĐH Bách Khoa, TP.HCM']])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"ĐH Bách Khoa, TP.HCM"')
  })
})
