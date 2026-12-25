'use client'

import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/cn'

/**
 * Hiển thị thông báo Toast phẳng ở góc trên màn hình.
 */
export function Toaster() {
  const { toasts, dismissToast } = useApp()

  if (toasts.length === 0) return null

  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-[60] flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg',
            toast.variant === 'success' &&
              'border-green-200 bg-status-successSoft text-status-success',
            toast.variant === 'error' &&
              'border-red-200 bg-status-dangerSoft text-status-danger',
            toast.variant === 'info' &&
              'border-sky-200 bg-ocean-soft text-ocean-dark',
          )}
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          )}
          {toast.variant === 'error' && (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          {toast.variant === 'info' && <Info className="h-5 w-5 shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Đóng thông báo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
