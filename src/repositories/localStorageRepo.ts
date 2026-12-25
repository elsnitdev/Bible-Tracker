/**
 * Triển khai IDataRepository chạy trên localStorage cho giai đoạn Frontend.
 * Đảm bảo toàn bộ ràng buộc UNIQUE, bảo vệ ngày tương lai, phân quyền và Rate Limit tra cứu SĐT.
 */

import {
  BIRTH_YEAR_MAX,
  BIRTH_YEAR_MIN,
  PHONE_LOOKUP_RATE_LIMIT,
  STORAGE_KEYS,
} from '@/config/constants'
import { getTodayVN, isValidVietnamPhone, normalizePhone } from '@/lib/date'
import type {
  AdminUser,
  Area,
  AttendanceRecord,
  AuthSession,
  DatabaseSchema,
  Holiday,
  Student,
} from '@/types/domain'
import type {
  CreateAdminInput,
  CreateAreaInput,
  CreateHolidayInput,
  CreateStudentInput,
  IDataRepository,
  LookupStudentResult,
  UpdateAdminInput,
  UpdateAreaInput,
  UpdateStudentInput,
} from '@/repositories/interfaces'
import { createSeedDatabase } from '@/repositories/seedData'

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${Date.now()}-${rand}`
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export class LocalStorageRepository implements IDataRepository {
  private memoryDb: DatabaseSchema | null = null

  private readDbSync(): DatabaseSchema {
    if (!isBrowser()) {
      if (!this.memoryDb) this.memoryDb = createSeedDatabase()
      return this.memoryDb
    }

    const raw = window.localStorage.getItem(STORAGE_KEYS.DB)
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as DatabaseSchema
        if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.areas)) {
          return parsed
        }
      } catch {
        // Bỏ qua dữ liệu hỏng và khởi tạo lại seed
      }
    }

    const seeded = createSeedDatabase()
    this.writeDbSync(seeded)
    return seeded
  }

  private writeDbSync(db: DatabaseSchema): void {
    this.memoryDb = db
    if (isBrowser()) {
      window.localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db))
    }
  }

  async getDatabase(): Promise<DatabaseSchema> {
    return this.readDbSync()
  }

  async resetSeedData(): Promise<DatabaseSchema> {
    const seeded = createSeedDatabase()
    this.writeDbSync(seeded)
    return seeded
  }

  async getSession(): Promise<AuthSession | null> {
    if (!isBrowser()) return null
    const raw = window.localStorage.getItem(STORAGE_KEYS.SESSION)
    if (!raw) return null
    try {
      const session = JSON.parse(raw) as AuthSession
      const db = this.readDbSync()
      const user = db.admins.find(
        (a) => a.id === session.adminId && a.isActive,
      )
      if (!user) {
        window.localStorage.removeItem(STORAGE_KEYS.SESSION)
        return null
      }
      return {
        adminId: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        areaId: user.areaId,
      }
    } catch {
      return null
    }
  }

  async login(username: string, password: string): Promise<AuthSession> {
    const db = this.readDbSync()
    const cleanUser = username.trim().toLowerCase()
    const admin = db.admins.find(
      (a) => a.username.toLowerCase() === cleanUser && a.password === password,
    )
    if (!admin) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.')
    }
    if (!admin.isActive) {
      throw new Error('Tài khoản này đang bị khóa. Vui lòng liên hệ Super Admin.')
    }

    const session: AuthSession = {
      adminId: admin.id,
      username: admin.username,
      fullName: admin.fullName,
      role: admin.role,
      areaId: admin.areaId,
    }
    if (isBrowser()) {
      window.localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session))
    }
    return session
  }

  async logout(): Promise<void> {
    if (isBrowser()) {
      window.localStorage.removeItem(STORAGE_KEYS.SESSION)
    }
  }

  async lookupStudentByPhone(rawPhone: string): Promise<LookupStudentResult> {
    const now = Date.now()
    if (isBrowser()) {
      const rawTs = window.localStorage.getItem(STORAGE_KEYS.LOOKUP_TIMESTAMPS)
      let timestamps: number[] = []
      if (rawTs) {
        try {
          timestamps = (JSON.parse(rawTs) as number[]).filter(
            (ts) => now - ts < PHONE_LOOKUP_RATE_LIMIT.WINDOW_MS,
          )
        } catch {
          timestamps = []
        }
      }

      if (timestamps.length >= PHONE_LOOKUP_RATE_LIMIT.MAX_REQUESTS) {
        const oldest = timestamps[0]
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil(
            (PHONE_LOOKUP_RATE_LIMIT.WINDOW_MS - (now - oldest)) / 1000,
          ),
        )
        return {
          student: null,
          areaName: null,
          rateLimited: true,
          retryAfterSeconds,
        }
      }

      timestamps.push(now)
      window.localStorage.setItem(
        STORAGE_KEYS.LOOKUP_TIMESTAMPS,
        JSON.stringify(timestamps),
      )
    }

    const normalized = normalizePhone(rawPhone)
    const db = this.readDbSync()
    const student = db.students.find((s) => s.phone === normalized) ?? null
    const areaName = student
      ? db.areas.find((a) => a.id === student.areaId)?.name ?? null
      : null

    return {
      student,
      areaName,
      rateLimited: false,
    }
  }

  async createStudent(input: CreateStudentInput): Promise<Student> {
    const db = this.readDbSync()
    const normalizedPhone = normalizePhone(input.phone)
    if (!isValidVietnamPhone(normalizedPhone)) {
      throw new Error('Số điện thoại không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0).')
    }
    if (db.students.some((s) => s.phone === normalizedPhone)) {
      throw new Error(`Số điện thoại ${normalizedPhone} đã tồn tại trong hệ thống.`)
    }
    if (input.birthYear < BIRTH_YEAR_MIN || input.birthYear > BIRTH_YEAR_MAX) {
      throw new Error(`Năm sinh phải nằm trong khoảng ${BIRTH_YEAR_MIN}–${BIRTH_YEAR_MAX}.`)
    }

    const student: Student = {
      id: generateId('stu'),
      fullName: input.fullName.trim(),
      phone: normalizedPhone,
      birthYear: input.birthYear,
      school: input.school.trim(),
      areaId: input.areaId,
      joinDate: input.joinDate || getTodayVN(),
      isActive: true,
      inactiveDate: null,
      note: input.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    }

    db.students = [...db.students, student]
    this.writeDbSync(db)
    return student
  }

  async bulkCreateStudents(
    inputs: CreateStudentInput[],
  ): Promise<{ created: Student[]; errors: string[] }> {
    const created: Student[] = []
    const errors: string[] = []

    for (let i = 0; i < inputs.length; i += 1) {
      try {
        const stu = await this.createStudent(inputs[i])
        created.push(stu)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi không xác định'
        errors.push(`Dòng ${i + 1} (${inputs[i].fullName || 'Chưa có tên'}): ${msg}`)
      }
    }

    return { created, errors }
  }

  async updateStudent(id: string, input: UpdateStudentInput): Promise<Student> {
    const db = this.readDbSync()
    const idx = db.students.findIndex((s) => s.id === id)
    if (idx === -1) throw new Error('Không tìm thấy sinh viên.')

    const current = db.students[idx]
    let nextPhone = current.phone
    if (input.phone !== undefined) {
      nextPhone = normalizePhone(input.phone)
      if (!isValidVietnamPhone(nextPhone)) {
        throw new Error('Số điện thoại không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0).')
      }
      if (db.students.some((s) => s.id !== id && s.phone === nextPhone)) {
        throw new Error(`Số điện thoại ${nextPhone} đã được dùng cho sinh viên khác.`)
      }
    }

    const nextIsActive = input.isActive ?? current.isActive
    let nextInactiveDate =
      input.inactiveDate !== undefined ? input.inactiveDate : current.inactiveDate

    if (!nextIsActive && !nextInactiveDate) {
      nextInactiveDate = getTodayVN()
    }
    if (nextIsActive) {
      nextInactiveDate = null
    }

    const updated: Student = {
      ...current,
      fullName: input.fullName !== undefined ? input.fullName.trim() : current.fullName,
      phone: nextPhone,
      birthYear: input.birthYear ?? current.birthYear,
      school: input.school !== undefined ? input.school.trim() : current.school,
      areaId: input.areaId ?? current.areaId,
      joinDate: input.joinDate ?? current.joinDate,
      isActive: nextIsActive,
      inactiveDate: nextInactiveDate,
      note: input.note !== undefined ? input.note.trim() || undefined : current.note,
    }

    db.students = db.students.map((s) => (s.id === id ? updated : s))
    this.writeDbSync(db)
    return updated
  }

  async upsertAttendance(
    studentId: string,
    readingDate: string,
    isRead: boolean,
    adminId: string,
  ): Promise<AttendanceRecord> {
    const today = getTodayVN()
    if (readingDate > today) {
      throw new Error('Không thể điểm danh cho ngày trong tương lai.')
    }

    const db = this.readDbSync()
    const nowIso = new Date().toISOString()
    const existingIdx = db.attendance.findIndex(
      (r) => r.studentId === studentId && r.readingDate === readingDate,
    )

    if (existingIdx >= 0) {
      const updated: AttendanceRecord = {
        ...db.attendance[existingIdx],
        isRead,
        updatedByAdminId: adminId,
        updatedAt: nowIso,
      }
      db.attendance = db.attendance.map((r, i) =>
        i === existingIdx ? updated : r,
      )
      this.writeDbSync(db)
      return updated
    }

    const created: AttendanceRecord = {
      id: generateId('att'),
      studentId,
      readingDate,
      isRead,
      updatedByAdminId: adminId,
      updatedAt: nowIso,
    }
    db.attendance = [...db.attendance, created]
    this.writeDbSync(db)
    return created
  }

  async batchSetAttendance(
    studentIds: string[],
    readingDate: string,
    isRead: boolean,
    adminId: string,
  ): Promise<AttendanceRecord[]> {
    const today = getTodayVN()
    if (readingDate > today) {
      throw new Error('Không thể điểm danh cho ngày trong tương lai.')
    }

    const db = this.readDbSync()
    const nowIso = new Date().toISOString()
    const targetSet = new Set(studentIds)
    const updatedRecords: AttendanceRecord[] = []
    const existingByStudent = new Map<string, AttendanceRecord>()

    const nextAttendance = db.attendance.map((rec) => {
      if (rec.readingDate === readingDate && targetSet.has(rec.studentId)) {
        const updated: AttendanceRecord = {
          ...rec,
          isRead,
          updatedByAdminId: adminId,
          updatedAt: nowIso,
        }
        existingByStudent.set(rec.studentId, updated)
        updatedRecords.push(updated)
        return updated
      }
      return rec
    })

    for (const studentId of studentIds) {
      if (!existingByStudent.has(studentId)) {
        const created: AttendanceRecord = {
          id: generateId('att'),
          studentId,
          readingDate,
          isRead,
          updatedByAdminId: adminId,
          updatedAt: nowIso,
        }
        nextAttendance.push(created)
        updatedRecords.push(created)
      }
    }

    db.attendance = nextAttendance
    this.writeDbSync(db)
    return updatedRecords
  }

  async createHoliday(input: CreateHolidayInput): Promise<Holiday> {
    const db = this.readDbSync()
    const duplicate = db.holidays.some(
      (h) =>
        h.holidayDate === input.holidayDate &&
        h.areaId === input.areaId,
    )
    if (duplicate) {
      throw new Error('Ngày nghỉ này đã được đánh dấu cho phạm vi đã chọn.')
    }

    const created: Holiday = {
      id: generateId('hol'),
      holidayDate: input.holidayDate,
      title: input.title.trim() || 'Ngày nghỉ lễ',
      areaId: input.areaId,
      createdByAdminId: input.createdByAdminId,
      createdAt: new Date().toISOString(),
    }

    db.holidays = [...db.holidays, created]
    this.writeDbSync(db)
    return created
  }

  async deleteHoliday(id: string, requester: AuthSession): Promise<void> {
    const db = this.readDbSync()
    const target = db.holidays.find((h) => h.id === id)
    if (!target) throw new Error('Không tìm thấy ngày nghỉ.')

    if (requester.role !== 'SUPER_ADMIN') {
      if (target.areaId === null || target.areaId !== requester.areaId) {
        throw new Error('Bạn không có quyền xóa ngày nghỉ toàn hệ thống hoặc của khu vực khác.')
      }
    }

    db.holidays = db.holidays.filter((h) => h.id !== id)
    this.writeDbSync(db)
  }

  async createArea(input: CreateAreaInput): Promise<Area> {
    const db = this.readDbSync()
    const cleanName = input.name.trim()
    if (!cleanName) throw new Error('Tên khu vực không được để trống.')
    if (
      db.areas.some((a) => a.name.toLowerCase() === cleanName.toLowerCase())
    ) {
      throw new Error('Tên khu vực đã tồn tại.')
    }

    const created: Area = {
      id: generateId('area'),
      name: cleanName,
      description: input.description.trim(),
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    db.areas = [...db.areas, created]
    this.writeDbSync(db)
    return created
  }

  async updateArea(id: string, input: UpdateAreaInput): Promise<Area> {
    const db = this.readDbSync()
    const current = db.areas.find((a) => a.id === id)
    if (!current) throw new Error('Không tìm thấy khu vực.')

    const updated: Area = {
      ...current,
      name: input.name !== undefined ? input.name.trim() : current.name,
      description:
        input.description !== undefined
          ? input.description.trim()
          : current.description,
      isActive: input.isActive ?? current.isActive,
    }
    db.areas = db.areas.map((a) => (a.id === id ? updated : a))
    this.writeDbSync(db)
    return updated
  }

  async createAdmin(input: CreateAdminInput): Promise<AdminUser> {
    const db = this.readDbSync()
    const cleanUsername = input.username.trim().toLowerCase()
    if (!cleanUsername) throw new Error('Tên đăng nhập không được để trống.')
    if (db.admins.some((a) => a.username.toLowerCase() === cleanUsername)) {
      throw new Error(`Tên đăng nhập "${cleanUsername}" đã tồn tại.`)
    }
    if (input.role === 'ADMIN' && !input.areaId) {
      throw new Error('Admin khu vực phải được gán một Khu vực cụ thể.')
    }

    const created: AdminUser = {
      id: generateId('admin'),
      username: cleanUsername,
      password: input.password,
      fullName: input.fullName.trim(),
      role: input.role,
      areaId: input.role === 'SUPER_ADMIN' ? null : input.areaId,
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    db.admins = [...db.admins, created]
    this.writeDbSync(db)
    return created
  }

  async updateAdmin(id: string, input: UpdateAdminInput): Promise<AdminUser> {
    const db = this.readDbSync()
    const current = db.admins.find((a) => a.id === id)
    if (!current) throw new Error('Không tìm thấy tài khoản Admin.')

    const nextRole = input.role ?? current.role
    const nextAreaId =
      nextRole === 'SUPER_ADMIN'
        ? null
        : input.areaId !== undefined
          ? input.areaId
          : current.areaId

    if (nextRole === 'ADMIN' && !nextAreaId) {
      throw new Error('Admin khu vực phải được gán một Khu vực cụ thể.')
    }

    const updated: AdminUser = {
      ...current,
      fullName:
        input.fullName !== undefined ? input.fullName.trim() : current.fullName,
      password:
        input.password !== undefined && input.password.length > 0
          ? input.password
          : current.password,
      role: nextRole,
      areaId: nextAreaId,
      isActive: input.isActive ?? current.isActive,
    }
    db.admins = db.admins.map((a) => (a.id === id ? updated : a))
    this.writeDbSync(db)
    return updated
  }
}
