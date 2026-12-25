'use client'

/**
 * Hook quản lý khoảng thời gian thống kê (Từ tháng – Đến tháng + Năm) cùng 4 nút preset nhanh.
 */

import { useCallback, useMemo, useState } from 'react'
import { getPeriodDateBounds, parseDateParts } from '@/lib/date'
import type { PeriodRange } from '@/types/domain'

export type PeriodPresetKey =
  | 'CURRENT_MONTH'
  | 'FEB_TO_MAY'
  | 'LAST_3_MONTHS'
  | 'YEAR_TO_DATE'

export function usePeriodRange(today: string) {
  const { year: currentYear, month: currentMonth } = useMemo(
    () => parseDateParts(today),
    [today],
  )

  const [range, setRange] = useState<PeriodRange>({
    year: currentYear,
    fromMonth: currentMonth,
    toMonth: currentMonth,
  })

  const setYear = useCallback((year: number) => {
    setRange((prev) => ({ ...prev, year }))
  }, [])

  const setFromMonth = useCallback((fromMonth: number) => {
    setRange((prev) => ({
      ...prev,
      fromMonth,
      toMonth: prev.toMonth < fromMonth ? fromMonth : prev.toMonth,
    }))
  }, [])

  const setToMonth = useCallback((toMonth: number) => {
    setRange((prev) => ({
      ...prev,
      fromMonth: prev.fromMonth > toMonth ? toMonth : prev.fromMonth,
      toMonth,
    }))
  }, [])

  const applyPreset = useCallback(
    (preset: PeriodPresetKey) => {
      switch (preset) {
        case 'CURRENT_MONTH':
          setRange({
            year: currentYear,
            fromMonth: currentMonth,
            toMonth: currentMonth,
          })
          break
        case 'FEB_TO_MAY':
          setRange({ year: currentYear, fromMonth: 2, toMonth: 5 })
          break
        case 'LAST_3_MONTHS':
          setRange({
            year: currentYear,
            fromMonth: Math.max(1, currentMonth - 2),
            toMonth: currentMonth,
          })
          break
        case 'YEAR_TO_DATE':
          setRange({
            year: currentYear,
            fromMonth: 1,
            toMonth: currentMonth,
          })
          break
      }
    },
    [currentYear, currentMonth],
  )

  const bounds = useMemo(
    () => getPeriodDateBounds(range.year, range.fromMonth, range.toMonth),
    [range.year, range.fromMonth, range.toMonth],
  )

  const periodLabel = useMemo(() => {
    if (range.fromMonth === range.toMonth) {
      return `Tháng ${range.fromMonth}/${range.year}`
    }
    return `Tháng ${range.fromMonth} – Tháng ${range.toMonth}/${range.year}`
  }, [range])

  return {
    range,
    bounds,
    periodLabel,
    isSingleMonth: range.fromMonth === range.toMonth,
    currentYear,
    setYear,
    setFromMonth,
    setToMonth,
    applyPreset,
  }
}
