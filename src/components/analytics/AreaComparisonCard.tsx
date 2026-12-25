'use client'

/**
 * Khối So sánh Khu vực (chỉ hiển thị cho SUPER_ADMIN).
 */

import { MapPin } from 'lucide-react'
import { RateBadge } from '@/components/shared'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export interface AreaComparisonItem {
  areaId: string
  areaName: string
  studentCount: number
  rate: number | null
  above80Count: number
}

export function AreaComparisonCard({ items }: { items: AreaComparisonItem[] }) {
  if (items.length === 0) return null

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-ocean" />
          <span>So Sánh Theo Khu Vực</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.areaId}
            className="rounded-xl border border-surface-border bg-surface-canvas p-3"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-primary">
                  {item.areaName}
                </p>
                <p className="text-xs tabular-nums text-ink-secondary">
                  {item.studentCount} SV · {item.above80Count} SV đạt ≥ 80%
                </p>
              </div>
              <RateBadge rate={item.rate} />
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-ocean"
                style={{ width: `${Math.min(100, item.rate ?? 0)}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
