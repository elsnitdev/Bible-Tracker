/**
 * Cấu hình hằng số dùng chung toàn hệ thống (Ngưỡng, Phân trang, Sort, Storage).
 */

import type { StudentSortKey, ThresholdLevel } from '@/types/domain'

export const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh'

export const BIRTH_YEAR_MIN = 1980
export const BIRTH_YEAR_MAX = 2015

export const READING_THRESHOLDS: readonly ThresholdLevel[] = [50, 70, 80] as const

export const ABSENT_ALERT_DAYS = 3

export const PAGE_SIZE_OPTIONS = [10, 20, 30] as const
export const DEFAULT_PAGE_SIZE = 10

export const PHONE_LOOKUP_RATE_LIMIT = {
  MAX_REQUESTS: 20,
  WINDOW_MS: 60_000,
} as const

export const STORAGE_KEYS = {
  DB: 'bible_tracker_db_v1',
  SESSION: 'bible_tracker_session_v1',
  REMEMBERED_PHONE: 'bible_tracker_remembered_phone_v1',
  LOOKUP_TIMESTAMPS: 'bible_tracker_lookup_timestamps_v1',
} as const

export interface SortOptionItem {
  value: StudentSortKey
  label: string
}

export const BASE_SORT_OPTIONS: readonly SortOptionItem[] = [
  { value: 'name_asc', label: 'Tên (A → Z)' },
  { value: 'name_desc', label: 'Tên (Z → A)' },
  { value: 'age_asc', label: 'Tuổi (Trẻ → Lớn)' },
  { value: 'age_desc', label: 'Tuổi (Lớn → Trẻ)' },
  { value: 'streak_desc', label: 'Streak (Cao → Thấp)' },
  { value: 'streak_asc', label: 'Streak (Thấp → Cao)' },
] as const

export const ANALYTICS_SORT_OPTIONS: readonly SortOptionItem[] = [
  { value: 'rate_desc', label: 'Tỉ lệ % (Cao → Thấp)' },
  { value: 'rate_asc', label: 'Tỉ lệ % (Thấp → Cao)' },
  ...BASE_SORT_OPTIONS,
] as const

export const WEEKDAY_SHORT_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const
export const ACTIVE_WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const

export const SAMPLE_ADMIN_ACCOUNTS = [
  { username: 'superadmin', password: '123456', label: 'Super Admin (Toàn hệ thống)' },
  { username: 'adminkv1', password: '123456', label: 'Admin Khu vực 1' },
  { username: 'adminkv2', password: '123456', label: 'Admin Khu vực 2' },
] as const
