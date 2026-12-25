'use client'

/**
 * Thanh phân trang chuẩn Mobile-First (touch target >= 44px),
 * hỗ trợ chuyển trang và đổi số dòng hiển thị (10 / 20 / 30).
 */

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PAGE_SIZE_OPTIONS } from '@/config/constants'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'

export interface PaginationBarProps {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  startIndex: number
  endIndex: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

export function PaginationBar({
  page,
  pageSize,
  totalItems,
  totalPages,
  startIndex,
  endIndex,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  if (totalItems === 0) return null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center justify-between gap-3 sm:justify-start">
        <p className="text-xs font-medium tabular-nums text-ink-secondary sm:text-sm">
          Hiển thị{' '}
          <span className="font-bold text-ink-primary">
            {startIndex + 1}–{endIndex}
          </span>{' '}
          / <span className="font-bold text-ink-primary">{totalItems}</span>
        </p>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor="page-size-select"
            className="text-xs text-ink-muted whitespace-nowrap"
          >
            Dòng/trang:
          </label>
          <Select
            id="page-size-select"
            aria-label="Số dòng mỗi trang"
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="w-20 min-h-[44px] py-1 text-sm tabular-nums"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Trang trước"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Trước</span>
        </Button>

        <span className="px-2 text-sm font-semibold tabular-nums text-ink-primary">
          Trang {page} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Trang sau"
        >
          <span>Sau</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
