'use client'

/**
 * Trang Quản Trị Hệ Thống (/admin/system) — CHỈ DÀNH CHO SUPER_ADMIN:
 * - Tab 1: Quản lý Khu vực (Areas)
 * - Tab 2: Quản lý Tài khoản Admin (Admins: tạo mới, gán khu vực, đổi mật khẩu, khóa/mở)
 * - Nút Khôi phục dữ liệu mẫu.
 */

import { useState } from 'react'
import {
  AlertCircle,
  KeyRound,
  Lock,
  MapPin,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCog,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApp } from '@/context/AppContext'
import type { AdminUser, Role } from '@/types/domain'

export default function SystemAdminPage() {
  const {
    db,
    session,
    createArea,
    updateArea,
    createAdmin,
    updateAdmin,
    resetSeedData,
    showToast,
  } = useApp()

  // Form Area
  const [areaName, setAreaName] = useState('')
  const [areaDesc, setAreaDesc] = useState('')
  const [areaError, setAreaError] = useState<string | null>(null)

  // Form Admin
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('123456')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<Role>('ADMIN')
  const [adminAreaId, setAdminAreaId] = useState(db.areas[0]?.id ?? '')
  const [adminError, setAdminError] = useState<string | null>(null)

  // Modal đổi mật khẩu & xác nhận reset
  const [resetPassTarget, setResetPassTarget] = useState<AdminUser | null>(null)
  const [newPassword, setNewPassword] = useState('123456')
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  if (session?.role !== 'SUPER_ADMIN') {
    return (
      <Card className="border-red-200">
        <CardContent className="flex flex-col items-center py-10 text-center">
          <ShieldAlert className="mb-3 h-10 w-10 text-status-danger" />
          <h1 className="text-lg font-bold text-ink-primary">
            Không Có Quyền Truy Cập
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Chỉ tài khoản Super Admin mới có quyền quản trị Khu vực và tài khoản
            Admin.
          </p>
        </CardContent>
      </Card>
    )
  }

  const handleCreateArea = async (e: React.FormEvent) => {
    e.preventDefault()
    setAreaError(null)
    try {
      await createArea({ name: areaName, description: areaDesc })
      setAreaName('')
      setAreaDesc('')
    } catch (err) {
      setAreaError(err instanceof Error ? err.message : 'Lỗi tạo khu vực.')
    }
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    setAdminError(null)
    try {
      await createAdmin({
        username,
        password,
        fullName,
        role,
        areaId: role === 'SUPER_ADMIN' ? null : adminAreaId || db.areas[0]?.id || null,
      })
      setUsername('')
      setFullName('')
      setPassword('123456')
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Lỗi tạo tài khoản.')
    }
  }

  const handleConfirmResetPassword = async () => {
    if (!resetPassTarget || !newPassword.trim()) return
    try {
      await updateAdmin(resetPassTarget.id, { password: newPassword.trim() })
      setResetPassTarget(null)
      setNewPassword('123456')
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể đổi mật khẩu.',
        'error',
      )
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">
            Quản Trị Hệ Thống
          </h1>
          <p className="text-xs text-ink-secondary">
            Quản lý Khu vực, phân quyền Admin và dữ liệu hệ thống
          </p>
        </div>

        <Button
          type="button"
          variant="dangerOutline"
          onClick={() => setConfirmResetOpen(true)}
        >
          <RotateCcw className="h-4 w-4" />
          <span>Khôi phục dữ liệu mẫu</span>
        </Button>
      </div>

      <Tabs defaultValue="areas">
        <TabsList>
          <TabsTrigger value="areas">
            <MapPin className="h-4 w-4" />
            <span>Khu vực ({db.areas.length})</span>
          </TabsTrigger>
          <TabsTrigger value="admins">
            <UserCog className="h-4 w-4" />
            <span>Tài khoản Admin ({db.admins.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Quản lý Khu vực */}
        <TabsContent value="areas" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Tạo Khu Vực Mới</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateArea} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="area-name">Tên khu vực *</Label>
                    <Input
                      id="area-name"
                      required
                      placeholder="Ví dụ: Khu vực 3 — Bình Thạnh"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="area-desc">Mô tả</Label>
                    <Input
                      id="area-desc"
                      placeholder="Mô tả ngắn gọn về khu vực"
                      value={areaDesc}
                      onChange={(e) => setAreaDesc(e.target.value)}
                    />
                  </div>
                </div>

                {areaError && (
                  <div className="flex items-center gap-2 rounded-lg bg-status-dangerSoft p-3 text-sm text-status-danger">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{areaError}</span>
                  </div>
                )}

                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  <span>Thêm khu vực</span>
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {db.areas.map((area) => {
              const stuCount = db.students.filter(
                (s) => s.areaId === area.id,
              ).length
              const admCount = db.admins.filter(
                (a) => a.areaId === area.id,
              ).length
              return (
                <div
                  key={area.id}
                  className="flex flex-col gap-3 rounded-xl border border-surface-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-ink-primary">
                        {area.name}
                      </p>
                      <Badge variant={area.isActive ? 'success' : 'neutral'}>
                        {area.isActive ? 'Đang hoạt động' : 'Tạm ẩn'}
                      </Badge>
                    </div>
                    {area.description && (
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {area.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs tabular-nums text-ink-muted">
                      {stuCount} sinh viên · {admCount} admin phụ trách
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void updateArea(area.id, { isActive: !area.isActive })
                    }
                  >
                    {area.isActive ? 'Tạm ẩn' : 'Kích hoạt'}
                  </Button>
                </div>
              )
            })}
          </div>
        </TabsContent>

        {/* Tab 2: Quản lý Tài khoản Admin */}
        <TabsContent value="admins" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Tạo Tài Khoản Admin Mới</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateAdmin} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="adm-user">Tên đăng nhập *</Label>
                    <Input
                      id="adm-user"
                      required
                      placeholder="adminkv3"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="adm-pass">Mật khẩu *</Label>
                    <Input
                      id="adm-pass"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="adm-name">Họ và tên *</Label>
                    <Input
                      id="adm-name"
                      required
                      placeholder="Nguyễn Quản Trị"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="adm-role">Vai trò</Label>
                    <Select
                      id="adm-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as Role)}
                    >
                      <option value="ADMIN">Admin Khu vực</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </Select>
                  </div>
                </div>

                {role === 'ADMIN' && (
                  <div className="space-y-1">
                    <Label htmlFor="adm-area">Gán khu vực phụ trách *</Label>
                    <Select
                      id="adm-area"
                      value={adminAreaId || db.areas[0]?.id || ''}
                      onChange={(e) => setAdminAreaId(e.target.value)}
                    >
                      {db.areas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}

                {adminError && (
                  <div className="flex items-center gap-2 rounded-lg bg-status-dangerSoft p-3 text-sm text-status-danger">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{adminError}</span>
                  </div>
                )}

                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  <span>Tạo tài khoản</span>
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {db.admins.map((adm) => {
              const areaName = adm.areaId
                ? db.areas.find((a) => a.id === adm.areaId)?.name ?? 'Khu vực'
                : 'Toàn hệ thống'
              const isSelf = adm.id === session.adminId

              return (
                <div
                  key={adm.id}
                  className="flex flex-col gap-3 rounded-xl border border-surface-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-ink-primary">
                        {adm.fullName}
                      </p>
                      <Badge
                        variant={
                          adm.role === 'SUPER_ADMIN' ? 'ocean' : 'neutral'
                        }
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {adm.role === 'SUPER_ADMIN'
                          ? 'Super Admin'
                          : 'Admin Khu vực'}
                      </Badge>
                      {!adm.isActive && <Badge variant="danger">Đã khóa</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      @{adm.username} · {areaName}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setResetPassTarget(adm)
                        setNewPassword('123456')
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Đổi mật khẩu</span>
                    </Button>

                    {!isSelf && (
                      <Button
                        type="button"
                        variant={adm.isActive ? 'dangerOutline' : 'secondary'}
                        size="sm"
                        onClick={() =>
                          void updateAdmin(adm.id, { isActive: !adm.isActive })
                        }
                      >
                        {adm.isActive ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Khóa</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Mở khóa</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog đổi mật khẩu */}
      <Dialog
        open={resetPassTarget !== null}
        onOpenChange={(open) => {
          if (!open) setResetPassTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Đổi Mật Khẩu Admin</DialogTitle>
            <DialogDescription>
              Đặt mật khẩu mới cho tài khoản{' '}
              <strong>@{resetPassTarget?.username}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1">
            <Label htmlFor="reset-pass-input">Mật khẩu mới</Label>
            <Input
              id="reset-pass-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetPassTarget(null)}
            >
              Hủy
            </Button>
            <Button type="button" onClick={handleConfirmResetPassword}>
              Lưu mật khẩu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog xác nhận khôi phục dữ liệu mẫu */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Khôi Phục Dữ Liệu Mẫu?</DialogTitle>
            <DialogDescription>
              Thao tác này sẽ đặt lại toàn bộ Khu vực, 36 Sinh viên, lịch sử
              điểm danh và ngày nghỉ lễ về trạng thái mặc định ban đầu.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmResetOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={async () => {
                await resetSeedData()
                setConfirmResetOpen(false)
              }}
            >
              Xác nhận khôi phục
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
