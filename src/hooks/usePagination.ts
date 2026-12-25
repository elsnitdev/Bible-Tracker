'use client'

/**
 * Hook phân trang Generic tái sử dụng xuyên suốt các trang (Sinh viên, Điểm danh, Thống kê).
 * Tự động reset về Trang 1 khi `resetDeps` (tìm kiếm, lọc, khu vực, sắp xếp) thay đổi.
 */

import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_PAGE_SIZE } from '@/config/constants'

export interface PaginationResult<T> {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  startIndex: number
  endIndex: number
  paginatedItems: T[]
  setPage: (nextPage: number) => void
  setPageSize: (nextSize: number) => void
}

export function usePagination<T>(
  items: T[],
  resetDeps: readonly unknown[] = [],
  initialPageSize: number = DEFAULT_PAGE_SIZE,
): PaginationResult<T> {
  const [page, setPageState] = useState(1)
  const [pageSize, setPageSizeState] = useState(initialPageSize)

  const resetKey = JSON.stringify(resetDeps)
  useEffect(() => {
    setPageState(1)
  }, [resetKey])

  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, totalPages)

  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize
  const endIndex = Math.min(startIndex + pageSize, totalItems)

  const paginatedItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex],
  )

  const setPage = (nextPage: number) => {
    setPageState(Math.max(1, Math.min(nextPage, totalPages)))
  }

  const setPageSize = (nextSize: number) => {
    setPageSizeState(nextSize)
    setPageState(1)
  }

  return {
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    paginatedItems,
    setPage,
    setPageSize,
  }
}
