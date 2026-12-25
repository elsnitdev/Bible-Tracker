'use client'

/**
 * Khối Cảnh báo cần khích lệ: sinh viên đang hoạt động có số ngày hợp lệ vắng liên tiếp >= 3.
 */

import { AlertTriangle } from 'lucide-react'
import { StudentIdentityBlock } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Student } from '@/types/domain'

export interface AbsentAlertItem {
  student: Student
  missedDays: number
}

export function AbsentAlertCard({
  items,
  areaNameMap,
  showAreaName,
}: {
  items: AbsentAlertItem[]
  areaNameMap: Record<string, string>
  showAreaName: boolean
}) {
  return (
    <Card className={items.length > 0 ? 'border-red-200' : undefined}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-status-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Cần Khích Lệ (Vắng ≥ 3 Ngày Liên Tiếp)</span>
          </CardTitle>
          <Badge variant={items.length > 0 ? 'danger' : 'success'}>
            {items.length} SV
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            Tuyệt vời! Hiện không có sinh viên nào vắng đọc từ 3 ngày hợp lệ liên
            tiếp trở lên.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map(({ student, missedDays }) => (
              <div
                key={student.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-status-dangerSoft/40 p-3"
              >
                <StudentIdentityBlock
                  student={student}
                  areaName={showAreaName ? areaNameMap[student.areaId] : undefined}
                  compact
                  showInactiveBadge={false}
                  className="flex-1"
                />
                <Badge variant="danger" className="shrink-0">
                  Vắng {missedDays} ngày
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
