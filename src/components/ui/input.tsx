import * as React from 'react'
import { cn } from '@/lib/cn'

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

/**
 * Ô nhập liệu chuẩn mobile-first: dùng text-base (16px) để tránh iOS Safari tự zoom.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex min-h-[44px] w-full rounded-lg border border-surface-borderStrong bg-white px-3 py-2 text-base text-ink-primary placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:border-ocean disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60',
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'
