'use client'

/**
 * Hook xử lý thao tác điểm danh 1 chạm và điểm danh hàng loạt,
 * kèm kiểm tra chặn ngày tương lai và hiển thị Toast phản hồi.
 */

import { useCallback } from 'react'
import { useApp } from '@/context/AppContext'

export function useAttendanceActions() {
  const { today, upsertAttendance, batchSetAttendance, showToast } = useApp()

  const toggleStudentAttendance = useCallback(
    async (studentId: string, readingDate: string, currentIsRead: boolean) => {
      if (readingDate > today) {
        showToast('Không thể điểm danh cho ngày tương lai.', 'error')
        return
      }
      try {
        await upsertAttendance(studentId, readingDate, !currentIsRead)
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Không thể cập nhật điểm danh.',
          'error',
        )
      }
    },
    [today, upsertAttendance, showToast],
  )

  const markAllForDate = useCallback(
    async (studentIds: string[], readingDate: string, isRead: boolean) => {
      if (readingDate > today) {
        showToast('Không thể điểm danh cho ngày tương lai.', 'error')
        return
      }
      if (studentIds.length === 0) return
      try {
        await batchSetAttendance(studentIds, readingDate, isRead)
        showToast(
          isRead
            ? `Đã đánh dấu Đã đọc cho ${studentIds.length} sinh viên.`
            : `Đã bỏ đánh dấu cho ${studentIds.length} sinh viên.`,
        )
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Lỗi cập nhật hàng loạt.',
          'error',
        )
      }
    },
    [today, batchSetAttendance, showToast],
  )

  return {
    toggleStudentAttendance,
    markAllForDate,
  }
}
