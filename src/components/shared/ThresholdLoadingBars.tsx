'use client'

/**
 * Khối 3 thanh loading ngang phẳng biểu diễn số sinh viên đạt ngưỡng đọc:
 * >= 50% (#38BDF8), >= 70% (#0284C7), >= 80% (#16A34A)
 * kèm bộ chọn (Selection) xem cả 3 hoặc chọn riêng từng ngưỡng để lọc đồng bộ danh sách bên dưới.
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/cn'
import type {
  PeriodThresholdStats,
  ThresholdLevel,
  ThresholdSelection,
} from '@/types/domain'

export interface ThresholdLoadingBarsProps {
  stats: PeriodThresholdStats
  selected: ThresholdSelection
  onSelectThreshold: (selection: ThresholdSelection) => void
}

const THRESHOLD_META: Record<
  ThresholdLevel,
  {
    label: string
    barClass: string
    badgeClass: string
    activeRing: string
  }
> = {
  50: {
    label: 'Đọc ≥ 50%',
    barClass: 'bg-ocean-light',
    badgeClass: 'bg-ocean-tint text-ocean-dark',
    activeRing: 'border-ocean-light bg-ocean-tint',
  },
  70: {
    label: 'Đọc ≥ 70%',
    barClass: 'bg-ocean',
    badgeClass: 'bg-ocean-soft text-ocean-dark',
    activeRing: 'border-ocean bg-ocean-tint',
  },
  80: {
    label: 'Đọc ≥ 80%',
    barClass: 'bg-status-success',
    badgeClass: 'bg-status-successSoft text-status-success',
    activeRing: 'border-status-success bg-green-50',
  },
}

const SELECTION_OPTIONS: { value: ThresholdSelection; label: string }[] = [
  { value: 'ALL', label: 'Tất cả (3 mức)' },
  { value: 50, label: '≥ 50%' },
  { value: 70, label: '≥ 70%' },
  { value: 80, label: '≥ 80%' },
]

export function ThresholdLoadingBars({
  stats,
  selected,
  onSelectThreshold,
}: ThresholdLoadingBarsProps) {
  const levelsToShow: ThresholdLevel[] =
    selected === 'ALL' ? [50, 70, 80] : [selected]

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Tỉ Lệ Sinh Viên Đạt Ngưỡng Đọc</CardTitle>
            <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
              Tính trên {stats.eligibleTotal} sinh viên có ngày hợp lệ trong kỳ
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SELECTION_OPTIONS.map((opt) => {
              const isActive = selected === opt.value
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => onSelectThreshold(opt.value)}
                  className={cn(
                    'min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors',
                    isActive
                      ? 'border-ocean bg-ocean text-white'
                      : 'border-surface-borderStrong bg-white text-ink-secondary hover:bg-surface-canvas',
                  )}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {levelsToShow.map((level) => {
          const bucket = stats.buckets[level]
          const meta = THRESHOLD_META[level]
          const isFocused = selected === level

          return (
            <button
              key={level}
              type="button"
              onClick={() =>
                onSelectThreshold(selected === level ? 'ALL' : level)
              }
              className={cn(
                'block w-full rounded-xl border p-3 text-left transition-colors',
                isFocused
                  ? meta.activeRing
                  : 'border-surface-border bg-white hover:bg-surface-canvas',
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-xs font-bold',
                      meta.badgeClass,
                    )}
                  >
                    {meta.label}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-ink-primary">
                    {bucket.count} / {stats.eligibleTotal} SV
                  </span>
                </div>
                <span className="text-sm font-bold tabular-nums text-ink-primary">
                  {bucket.percentage.toFixed(1)}%
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    meta.barClass,
                  )}
                  style={{ width: `${Math.min(100, Math.max(0, bucket.percentage))}%` }}
                />
              </div>
            </button>
          )
        })}
      </CardContent>
    </Card>
  )
}
