'use client'

/**
 * Bộ chọn khoảng thời gian thống kê (Từ tháng – Đến tháng + Năm)
 * kèm 4 nút chọn nhanh: Tháng hiện tại, Tháng 2 – Tháng 5, 3 tháng gần nhất, Từ đầu năm.
 */

import { CalendarRange } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import type { PeriodPresetKey } from '@/hooks/usePeriodRange'
import type { PeriodRange } from '@/types/domain'

export interface PeriodSelectorCardProps {
  range: PeriodRange
  currentYear: number
  onYearChange: (year: number) => void
  onFromMonthChange: (month: number) => void
  onToMonthChange: (month: number) => void
  onApplyPreset: (preset: PeriodPresetKey) => void
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

const PRESET_BUTTONS: { key: PeriodPresetKey; label: string }[] = [
  { key: 'CURRENT_MONTH', label: 'Tháng hiện tại' },
  { key: 'FEB_TO_MAY', label: 'Tháng 2 – Tháng 5' },
  { key: 'LAST_3_MONTHS', label: '3 tháng gần nhất' },
  { key: 'YEAR_TO_DATE', label: 'Từ đầu năm' },
]

export function PeriodSelectorCard({
  range,
  currentYear,
  onYearChange,
  onFromMonthChange,
  onToMonthChange,
  onApplyPreset,
}: PeriodSelectorCardProps) {
  const years = [currentYear - 1, currentYear, currentYear + 1]

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
          <CalendarRange className="h-4 w-4 text-ocean" />
          <span>Khoảng Thời Gian Thống Kê</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">
              Từ tháng
            </label>
            <Select
              aria-label="Từ tháng"
              value={String(range.fromMonth)}
              onChange={(e) => onFromMonthChange(Number(e.target.value))}
              className="tabular-nums"
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">
              Đến tháng
            </label>
            <Select
              aria-label="Đến tháng"
              value={String(range.toMonth)}
              onChange={(e) => onToMonthChange(Number(e.target.value))}
              className="tabular-nums"
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">
              Năm
            </label>
            <Select
              aria-label="Năm thống kê"
              value={String(range.year)}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="tabular-nums"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_BUTTONS.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => onApplyPreset(btn.key)}
              className="min-h-[44px] rounded-lg border border-surface-borderStrong bg-surface-canvas px-3 text-xs font-semibold text-ink-primary transition-colors hover:border-ocean hover:bg-ocean-tint hover:text-ocean-dark"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
