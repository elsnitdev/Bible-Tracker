'use client'

import * as React from 'react'
import { cn } from '@/lib/cn'

export type NativeSelectProps = React.SelectHTMLAttributes<HTMLSelectElement>

/**
 * Dropdown Select chuẩn mobile-first (min-h 44px, text-base 16px tránh iOS tự zoom).
 */
export const Select = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'min-h-[44px] w-full rounded-lg border border-surface-borderStrong bg-white px-3 py-2 text-base text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:border-ocean disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60',
          className,
        )}
        {...props}
      >
        {children}
      </select>
    )
  },
)
Select.displayName = 'Select'
