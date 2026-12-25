'use client'

/**
 * Khối hiển thị định danh sinh viên chuẩn hóa toàn hệ thống:
 * Luôn hiển thị: Họ và tên – Năm sinh – Trường đang theo học.
 * TUYỆT ĐỐI KHÔNG hiển thị Số điện thoại trong bất kỳ danh sách quản trị nào.
 */

import { GraduationCap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/cn'
import type { Student } from '@/types/domain'

export interface StudentIdentityBlockProps {
  student: Student
  areaName?: string
  compact?: boolean
  /** Chế độ thẻ lưới gọn (2–4 cột/hàng) cho thao tác điểm danh nhanh */
  tile?: boolean
  showInactiveBadge?: boolean
  className?: string
}

export function StudentIdentityBlock({
  student,
  areaName,
  compact = false,
  tile = false,
  showInactiveBadge = true,
  className,
}: StudentIdentityBlockProps) {
  if (tile) {
    return (
      <div className={cn('min-w-0', className)}>
        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-ink-primary sm:text-sm">
          {student.fullName}
        </p>

        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-secondary">
          <span className="shrink-0 rounded bg-ocean-tint px-1.5 py-0.5 font-semibold tabular-nums text-ocean-dark">
            {student.birthYear}
          </span>
          <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
            <GraduationCap
              className="h-3 w-3 shrink-0 text-ocean"
              aria-hidden="true"
            />
            <span className="truncate">{student.school}</span>
          </span>
        </div>

        {areaName && (
          <p className="mt-0.5 truncate text-[10px] font-medium text-ink-muted">
            {areaName}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            'truncate font-semibold text-ink-primary',
            compact ? 'text-sm' : 'text-base',
          )}
        >
          {student.fullName}
        </span>
        <span className="shrink-0 rounded bg-ocean-tint px-1.5 py-0.5 text-xs font-semibold tabular-nums text-ocean-dark">
          {student.birthYear}
        </span>
        {showInactiveBadge && !student.isActive && (
          <Badge variant="neutral">Tạm nghỉ</Badge>
        )}
      </div>

      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-secondary">
        <span className="inline-flex min-w-0 items-center gap-1 truncate">
          <GraduationCap
            className="h-3.5 w-3.5 shrink-0 text-ocean"
            aria-hidden="true"
          />
          <span className="truncate">{student.school}</span>
        </span>
        {areaName && (
          <span className="shrink-0 text-ink-muted">· {areaName}</span>
        )}
      </div>
    </div>
  )
}
