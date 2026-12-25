'use client'

/**
 * Các Badge trạng thái phẳng chuẩn màu sắc Ocean Blue & White.
 */

import { Flame } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export function RateBadge({ rate }: { rate: number | null }) {
  if (rate === null) {
    return <Badge variant="neutral">—</Badge>
  }
  if (rate >= 80) {
    return <Badge variant="success">{rate.toFixed(1)}%</Badge>
  }
  if (rate >= 50) {
    return <Badge variant="ocean">{rate.toFixed(1)}%</Badge>
  }
  return <Badge variant="danger">{rate.toFixed(1)}%</Badge>
}

export function StreakBadge({ streak }: { streak: number }) {
  return (
    <Badge variant={streak > 0 ? 'warning' : 'neutral'}>
      <Flame className="h-3.5 w-3.5" />
      <span>{streak} ngày</span>
    </Badge>
  )
}

export function ReadingStatusBadge({
  status,
}: {
  status: 'READ' | 'UNREAD' | 'OFF'
}) {
  if (status === 'READ') return <Badge variant="success">Đã đọc</Badge>
  if (status === 'OFF') return <Badge variant="warning">Ngày nghỉ</Badge>
  return <Badge variant="danger">Chưa đọc</Badge>
}
