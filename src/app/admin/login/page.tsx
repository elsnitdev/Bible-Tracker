'use client'

/**
 * Trang Đăng Nhập Quản Trị (/admin/login).
 * Hỗ trợ đăng nhập username + password và nút điền/đăng nhập nhanh tài khoản mẫu.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowLeft, BookOpen, KeyRound, Lock, User } from 'lucide-react'
import { SAMPLE_ADMIN_ACCOUNTS } from '@/config/constants'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useApp } from '@/context/AppContext'

export default function AdminLoginPage() {
  const router = useRouter()
  const { session, isReady, login } = useApp()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isReady && session) {
      router.replace('/admin/attendance')
    }
  }, [isReady, session, router])

  const submitCredentials = async (user: string, pass: string) => {
    setError(null)
    setIsSubmitting(true)
    try {
      await login(user, pass)
      router.replace('/admin/attendance')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Đăng nhập không thành công.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void submitCredentials(username, password)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-canvas px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ocean-dark hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Trang tra cứu sinh viên</span>
          </Link>
        </div>

        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-ocean text-white">
            <BookOpen className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary">
            Đăng Nhập Quản Trị
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Dành cho Super Admin và Admin Khu vực
          </p>
        </div>

        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-username">Tên đăng nhập</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="admin-username"
                    autoComplete="username"
                    placeholder="superadmin / adminkv1"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Mật khẩu</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-status-dangerSoft p-3 text-sm text-status-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isSubmitting || !isReady}
              >
                <KeyRound className="h-4 w-4" />
                <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              </Button>
            </form>

            {/* Nút đăng nhập nhanh tài khoản mẫu */}
            <div className="mt-5 border-t border-surface-border pt-4">
              <p className="mb-2 text-xs font-semibold text-ink-muted">
                Đăng nhập nhanh tài khoản mẫu (mật khẩu: 123456):
              </p>
              <div className="space-y-2">
                {SAMPLE_ADMIN_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => {
                      setUsername(acc.username)
                      setPassword(acc.password)
                      void submitCredentials(acc.username, acc.password)
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-ocean-soft bg-ocean-tint px-3.5 py-2 text-left text-xs font-semibold text-ocean-dark transition-colors hover:bg-ocean-soft"
                  >
                    <span>{acc.label}</span>
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-ink-primary">
                      {acc.username}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
