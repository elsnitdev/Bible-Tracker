/**
 * Engine tính 3 ngưỡng tỉ lệ đọc (>= 50%, >= 70%, >= 80%) trong một Period.
 * Chỉ tính trên tập sinh viên có `validDaysCount > 0`.
 */

import { READING_THRESHOLDS } from '@/config/constants'
import type {
  PeriodThresholdStats,
  StudentPeriodStats,
  ThresholdBucket,
  ThresholdLevel,
} from '@/types/domain'

/**
 * Tổng hợp số lượng và phần trăm sinh viên đạt từng ngưỡng (>=50%, >=70%, >=80%).
 */
export function calculatePeriodThresholds(
  statsList: StudentPeriodStats[],
): PeriodThresholdStats {
  const eligible = statsList.filter(
    (item) => item.validDaysCount > 0 && item.rate !== null,
  )
  const eligibleTotal = eligible.length

  const buckets = {} as Record<ThresholdLevel, ThresholdBucket>

  for (const threshold of READING_THRESHOLDS) {
    const count = eligible.filter(
      (item) => (item.rate ?? -1) >= threshold,
    ).length
    const percentage =
      eligibleTotal > 0
        ? Math.round((count / eligibleTotal) * 1000) / 10
        : 0

    buckets[threshold] = {
      threshold,
      count,
      percentage,
    }
  }

  return {
    eligibleTotal,
    buckets,
  }
}
