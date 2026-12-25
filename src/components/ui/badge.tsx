import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/cn'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums',
  {
    variants: {
      variant: {
        ocean: 'bg-ocean-soft text-ocean-dark',
        success: 'bg-status-successSoft text-status-success',
        danger: 'bg-status-dangerSoft text-status-danger',
        warning: 'bg-status-warningSoft text-status-warning',
        neutral: 'bg-slate-100 text-ink-secondary',
        outline: 'border border-surface-borderStrong bg-white text-ink-secondary',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}
