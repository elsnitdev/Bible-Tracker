'use client'

import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 min-h-[44px] px-4',
  {
    variants: {
      variant: {
        default: 'bg-ocean text-white hover:bg-ocean-hover active:bg-ocean-dark',
        secondary: 'bg-ocean-soft text-ocean-dark hover:bg-blue-200',
        outline:
          'border border-surface-borderStrong bg-white text-ink-primary hover:bg-surface-canvas',
        ghost: 'text-ink-secondary hover:bg-surface-canvas hover:text-ink-primary',
        danger: 'bg-status-danger text-white hover:bg-red-700',
        dangerOutline:
          'border border-red-200 bg-white text-status-danger hover:bg-status-dangerSoft',
        success: 'bg-status-success text-white hover:bg-green-700',
      },
      size: {
        default: 'min-h-[44px] px-4 py-2',
        sm: 'min-h-[44px] px-3 text-xs',
        lg: 'min-h-[48px] px-6 text-base',
        icon: 'min-h-[44px] min-w-[44px] p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
