'use client'

/**
 * Context toàn cục quản lý state dữ liệu, phiên đăng nhập, bộ lọc khu vực và thông báo Toast.
 * Giao tiếp hoàn toàn qua IDataRepository (tách biệt khỏi tầng lưu trữ cụ thể).
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { getTodayVN } from '@/lib/date'
import { buildAttendanceMap } from '@/lib/domain'
import {
  dataRepository,
  type CreateAdminInput,
  type CreateAreaInput,
  type CreateHolidayInput,
  type CreateStudentInput,
  type LookupStudentResult,
  type UpdateAdminInput,
  type UpdateAreaInput,
  type UpdateStudentInput,
} from '@/repositories'
import type {
  AttendanceMap,
  AuthSession,
  DatabaseSchema,
  Student,
} from '@/types/domain'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastItem {
  id: string
  message: string
  variant: ToastVariant
}

interface AppContextValue {
  db: DatabaseSchema
  attendanceMap: AttendanceMap
  session: AuthSession | null
  isReady: boolean
  today: string
  selectedAreaId: string // 'ALL' hoặc areaId cụ thể (chỉ Super Admin đổi được)
  setSelectedAreaId: (areaId: string) => void
  effectiveAreaId: string | null // null = toàn hệ thống (Super Admin chọn ALL)
  scopedStudents: Student[]
  toasts: ToastItem[]
  showToast: (message: string, variant?: ToastVariant) => void
  dismissToast: (id: string) => void

  // Actions
  refreshDb: () => Promise<void>
  login: (username: string, password: string) => Promise<AuthSession>
  logout: () => Promise<void>
  lookupStudentByPhone: (rawPhone: string) => Promise<LookupStudentResult>
  createStudent: (input: CreateStudentInput) => Promise<void>
  bulkCreateStudents: (
    inputs: CreateStudentInput[],
  ) => Promise<{ createdCount: number; errors: string[] }>
  updateStudent: (id: string, input: UpdateStudentInput) => Promise<void>
  upsertAttendance: (
    studentId: string,
    readingDate: string,
    isRead: boolean,
  ) => Promise<void>
  batchSetAttendance: (
    studentIds: string[],
    readingDate: string,
    isRead: boolean,
  ) => Promise<void>
  createHoliday: (
    input: Omit<CreateHolidayInput, 'createdByAdminId'>,
  ) => Promise<void>
  deleteHoliday: (id: string) => Promise<void>
  createArea: (input: CreateAreaInput) => Promise<void>
  updateArea: (id: string, input: UpdateAreaInput) => Promise<void>
  createAdmin: (input: CreateAdminInput) => Promise<void>
  updateAdmin: (id: string, input: UpdateAdminInput) => Promise<void>
  resetSeedData: () => Promise<void>
}

const EMPTY_DB: DatabaseSchema = {
  areas: [],
  admins: [],
  students: [],
  attendance: [],
  holidays: [],
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DatabaseSchema>(EMPTY_DB)
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [selectedAreaId, setSelectedAreaId] = useState<string>('ALL')
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const today = useMemo(() => getTodayVN(), [])

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-2), { id, message, variant }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3200)
    },
    [],
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const refreshDb = useCallback(async () => {
    const nextDb = await dataRepository.getDatabase()
    setDb(nextDb)
  }, [])

  useEffect(() => {
    let mounted = true
    async function init() {
      const [loadedDb, loadedSession] = await Promise.all([
        dataRepository.getDatabase(),
        dataRepository.getSession(),
      ])
      if (!mounted) return
      setDb(loadedDb)
      setSession(loadedSession)
      if (loadedSession?.role === 'ADMIN' && loadedSession.areaId) {
        setSelectedAreaId(loadedSession.areaId)
      }
      setIsReady(true)
    }
    void init()
    return () => {
      mounted = false
    }
  }, [])

  const attendanceMap: AttendanceMap = useMemo(
    () => buildAttendanceMap(db.attendance),
    [db.attendance],
  )

  const effectiveAreaId: string | null = useMemo(() => {
    if (session?.role === 'ADMIN') return session.areaId
    return selectedAreaId === 'ALL' ? null : selectedAreaId
  }, [session, selectedAreaId])

  const scopedStudents = useMemo(() => {
    if (!effectiveAreaId) return db.students
    return db.students.filter((s) => s.areaId === effectiveAreaId)
  }, [db.students, effectiveAreaId])

  const login = useCallback(async (username: string, password: string) => {
    const nextSession = await dataRepository.login(username, password)
    setSession(nextSession)
    setSelectedAreaId(
      nextSession.role === 'ADMIN' && nextSession.areaId
        ? nextSession.areaId
        : 'ALL',
    )
    return nextSession
  }, [])

  const logout = useCallback(async () => {
    await dataRepository.logout()
    setSession(null)
    setSelectedAreaId('ALL')
  }, [])

  const lookupStudentByPhone = useCallback(async (rawPhone: string) => {
    return dataRepository.lookupStudentByPhone(rawPhone)
  }, [])

  const createStudent = useCallback(
    async (input: CreateStudentInput) => {
      await dataRepository.createStudent(input)
      await refreshDb()
      showToast('Đã thêm sinh viên mới.')
    },
    [refreshDb, showToast],
  )

  const bulkCreateStudents = useCallback(
    async (inputs: CreateStudentInput[]) => {
      const res = await dataRepository.bulkCreateStudents(inputs)
      await refreshDb()
      if (res.created.length > 0) {
        showToast(`Đã nhập thành công ${res.created.length} sinh viên.`)
      }
      return { createdCount: res.created.length, errors: res.errors }
    },
    [refreshDb, showToast],
  )

  const updateStudent = useCallback(
    async (id: string, input: UpdateStudentInput) => {
      await dataRepository.updateStudent(id, input)
      await refreshDb()
      showToast('Đã cập nhật thông tin sinh viên.')
    },
    [refreshDb, showToast],
  )

  const upsertAttendance = useCallback(
    async (studentId: string, readingDate: string, isRead: boolean) => {
      if (!session) throw new Error('Vui lòng đăng nhập.')
      await dataRepository.upsertAttendance(
        studentId,
        readingDate,
        isRead,
        session.adminId,
      )
      await refreshDb()
    },
    [session, refreshDb],
  )

  const batchSetAttendance = useCallback(
    async (studentIds: string[], readingDate: string, isRead: boolean) => {
      if (!session) throw new Error('Vui lòng đăng nhập.')
      await dataRepository.batchSetAttendance(
        studentIds,
        readingDate,
        isRead,
        session.adminId,
      )
      await refreshDb()
    },
    [session, refreshDb],
  )

  const createHoliday = useCallback(
    async (input: Omit<CreateHolidayInput, 'createdByAdminId'>) => {
      if (!session) throw new Error('Vui lòng đăng nhập.')
      await dataRepository.createHoliday({
        ...input,
        createdByAdminId: session.adminId,
      })
      await refreshDb()
      showToast('Đã thêm ngày nghỉ lễ.')
    },
    [session, refreshDb, showToast],
  )

  const deleteHoliday = useCallback(
    async (id: string) => {
      if (!session) throw new Error('Vui lòng đăng nhập.')
      await dataRepository.deleteHoliday(id, session)
      await refreshDb()
      showToast('Đã xóa ngày nghỉ lễ.')
    },
    [session, refreshDb, showToast],
  )

  const createArea = useCallback(
    async (input: CreateAreaInput) => {
      await dataRepository.createArea(input)
      await refreshDb()
      showToast('Đã tạo khu vực mới.')
    },
    [refreshDb, showToast],
  )

  const updateArea = useCallback(
    async (id: string, input: UpdateAreaInput) => {
      await dataRepository.updateArea(id, input)
      await refreshDb()
      showToast('Đã cập nhật khu vực.')
    },
    [refreshDb, showToast],
  )

  const createAdmin = useCallback(
    async (input: CreateAdminInput) => {
      await dataRepository.createAdmin(input)
      await refreshDb()
      showToast('Đã tạo tài khoản Admin mới.')
    },
    [refreshDb, showToast],
  )

  const updateAdmin = useCallback(
    async (id: string, input: UpdateAdminInput) => {
      await dataRepository.updateAdmin(id, input)
      await refreshDb()
      showToast('Đã cập nhật tài khoản Admin.')
    },
    [refreshDb, showToast],
  )

  const resetSeedData = useCallback(async () => {
    const seeded = await dataRepository.resetSeedData()
    setDb(seeded)
    showToast('Đã khôi phục toàn bộ dữ liệu mẫu.')
  }, [showToast])

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      attendanceMap,
      session,
      isReady,
      today,
      selectedAreaId,
      setSelectedAreaId,
      effectiveAreaId,
      scopedStudents,
      toasts,
      showToast,
      dismissToast,
      refreshDb,
      login,
      logout,
      lookupStudentByPhone,
      createStudent,
      bulkCreateStudents,
      updateStudent,
      upsertAttendance,
      batchSetAttendance,
      createHoliday,
      deleteHoliday,
      createArea,
      updateArea,
      createAdmin,
      updateAdmin,
      resetSeedData,
    }),
    [
      db,
      attendanceMap,
      session,
      isReady,
      today,
      selectedAreaId,
      effectiveAreaId,
      scopedStudents,
      toasts,
      showToast,
      dismissToast,
      refreshDb,
      login,
      logout,
      lookupStudentByPhone,
      createStudent,
      bulkCreateStudents,
      updateStudent,
      upsertAttendance,
      batchSetAttendance,
      createHoliday,
      deleteHoliday,
      createArea,
      updateArea,
      createAdmin,
      updateAdmin,
      resetSeedData,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp phải được sử dụng bên trong AppProvider.')
  }
  return ctx
}
