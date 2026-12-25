/**
 * Hợp đồng dữ liệu (Repository Pattern) tách biệt hoàn toàn UI với tầng lưu trữ.
 * Mọi phương thức đều trả về Promise để dễ dàng chuyển từ LocalStorage sang API/Prisma.
 */

import type {
  AdminUser,
  Area,
  AttendanceRecord,
  AuthSession,
  DatabaseSchema,
  Holiday,
  Role,
  Student,
} from '@/types/domain'

export interface CreateStudentInput {
  fullName: string
  phone: string
  birthYear: number
  school: string
  areaId: string
  joinDate: string
  note?: string
}

export interface UpdateStudentInput {
  fullName?: string
  phone?: string
  birthYear?: number
  school?: string
  areaId?: string
  joinDate?: string
  isActive?: boolean
  inactiveDate?: string | null
  note?: string
}

export interface CreateAreaInput {
  name: string
  description: string
}

export interface UpdateAreaInput {
  name?: string
  description?: string
  isActive?: boolean
}

export interface CreateAdminInput {
  username: string
  password: string
  fullName: string
  role: Role
  areaId: string | null
}

export interface UpdateAdminInput {
  fullName?: string
  password?: string
  role?: Role
  areaId?: string | null
  isActive?: boolean
}

export interface CreateHolidayInput {
  holidayDate: string
  title: string
  areaId: string | null
  createdByAdminId: string
}

export interface LookupStudentResult {
  student: Student | null
  areaName: string | null
  rateLimited: boolean
  retryAfterSeconds?: number
}

export interface IDataRepository {
  getDatabase(): Promise<DatabaseSchema>
  resetSeedData(): Promise<DatabaseSchema>

  // Auth
  getSession(): Promise<AuthSession | null>
  login(username: string, password: string): Promise<AuthSession>
  logout(): Promise<void>

  // Public Student Lookup (có giới hạn tần suất 20 lần/phút)
  lookupStudentByPhone(rawPhone: string): Promise<LookupStudentResult>

  // Students
  createStudent(input: CreateStudentInput): Promise<Student>
  bulkCreateStudents(inputs: CreateStudentInput[]): Promise<{
    created: Student[]
    errors: string[]
  }>
  updateStudent(id: string, input: UpdateStudentInput): Promise<Student>

  // Attendance (UPSERT 1 chạm & Batch)
  upsertAttendance(
    studentId: string,
    readingDate: string,
    isRead: boolean,
    adminId: string,
  ): Promise<AttendanceRecord>
  batchSetAttendance(
    studentIds: string[],
    readingDate: string,
    isRead: boolean,
    adminId: string,
  ): Promise<AttendanceRecord[]>

  // Holidays
  createHoliday(input: CreateHolidayInput): Promise<Holiday>
  deleteHoliday(id: string, requester: AuthSession): Promise<void>

  // Areas (Super Admin)
  createArea(input: CreateAreaInput): Promise<Area>
  updateArea(id: string, input: UpdateAreaInput): Promise<Area>

  // Admins (Super Admin)
  createAdmin(input: CreateAdminInput): Promise<AdminUser>
  updateAdmin(id: string, input: UpdateAdminInput): Promise<AdminUser>
}
