'use client'

/**
 * Dropdown sắp xếp tái sử dụng cho Sinh viên, Điểm danh và Thống kê.
 */

import { ArrowUpDown } from 'lucide-react'
import { BASE_SORT_OPTIONS, type SortOptionItem } from '@/config/constants'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/cn'
import type { StudentSortKey } from '@/types/domain'

export interface SortSelectProps {
  value: StudentSortKey
  onChange: (value: StudentSortKey) => void
  options?: readonly SortOptionItem[]
  className?: string
}

export function SortSelect({
  value,
  onChange,
  options = BASE_SORT_OPTIONS,
  className,
}: SortSelectProps) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <ArrowUpDown className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted" />
      <Select
        aria-label="Sắp xếp danh sách"
        value={value}
        onChange={(e) => onChange(e.target.value as StudentSortKey)}
        className="pl-9 text-sm sm:text-base"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </Select>
    </div>
  )
}
