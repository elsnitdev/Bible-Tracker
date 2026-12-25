'use client'

/**
 * Trang Quản Lý Sinh Viên (/admin/students):
 * - Tìm kiếm (Tên, Năm sinh, Trường), Sort (Tên, Tuổi, Streak), lọc Trạng thái
 * - Card (mobile) / Table (desktop) dùng StudentIdentityBlock (TUYỆT ĐỐI ẨN SĐT)
 * - Phân trang, Modal Thêm/Sửa và Modal Nhập nhanh nhiều SV.
 */

import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, Upload } from 'lucide-react'
import {
  EmptyStateCard,
  PaginationBar,
  SortSelect,
  StreakBadge,
  StudentIdentityBlock,
} from '@/components/shared'
import { BulkImportDialog } from '@/components/students/BulkImportDialog'
import { StudentFormDialog } from '@/components/students/StudentFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useApp } from '@/context/AppContext'
import { usePagination, useStudentFilterSort } from '@/hooks'
import { cn } from '@/lib/cn'
import { formatDateVN } from '@/lib/date'
import { calculateStudentStreaks } from '@/lib/domain'
import type { Student, StudentStatusFilter } from '@/types/domain'

export default function StudentsPage() {
  const { db, scopedStudents, attendanceMap, today, session, effectiveAreaId } =
    useApp()
  const [statusFilter, setStatusFilter] =
    useState<StudentStatusFilter>('ACTIVE')
  const [formOpen, setFormOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)

  const areaNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const a of db.areas) map[a.id] = a.name
    return map
  }, [db.areas])

  const counts = useMemo(() => {
    const active = scopedStudents.filter((s) => s.isActive).length
    return {
      all: scopedStudents.length,
      active,
      inactive: scopedStudents.length - active,
    }
  }, [scopedStudents])

  const statusFiltered = useMemo(() => {
    const base =
      statusFilter === 'ACTIVE'
        ? scopedStudents.filter((s) => s.isActive)
        : statusFilter === 'INACTIVE'
          ? scopedStudents.filter((s) => !s.isActive)
          : scopedStudents

    return base.map((student) => ({
      student,
      streak: calculateStudentStreaks(
        student,
        attendanceMap,
        today,
        db.holidays,
      ).currentStreak,
    }))
  }, [scopedStudents, statusFilter, attendanceMap, today, db.holidays])

  const { searchQuery, setSearchQuery, sortKey, setSortKey, items: sortedItems } =
    useStudentFilterSort(statusFiltered, 'name_asc')

  const pagination = usePagination(sortedItems, [
    statusFilter,
    searchQuery,
    sortKey,
    effectiveAreaId,
  ])

  const openCreate = () => {
    setEditingStudent(null)
    setFormOpen(true)
  }

  const openEdit = (student: Student) => {
    setEditingStudent(student)
    setFormOpen(true)
  }

  const showAreaName = session?.role === 'SUPER_ADMIN' && effectiveAreaId === null

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">
            Quản Lý Sinh Viên
          </h1>
          <p className="text-xs text-ink-secondary">
            Hiển thị chuẩn Họ tên – Năm sinh – Trường (ẩn SĐT trên danh sách)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setBulkOpen(true)}
          >
            <Upload className="h-4 w-4" />
            <span>Nhập nhanh</span>
          </Button>
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Thêm sinh viên</span>
          </Button>
        </div>
      </div>

      {/* Tìm kiếm, Sort & Lọc trạng thái */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              placeholder="Tìm tên, năm sinh, trường..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <SortSelect value={sortKey} onChange={setSortKey} />
        </div>

        <div className="flex gap-1.5">
          {(
            [
              { key: 'ACTIVE', label: `Đang sinh hoạt (${counts.active})` },
              { key: 'INACTIVE', label: `Tạm nghỉ (${counts.inactive})` },
              { key: 'ALL', label: `Tất cả (${counts.all})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={cn(
                'min-h-[44px] flex-1 rounded-lg border px-2 text-xs font-semibold tabular-nums transition-colors',
                statusFilter === tab.key
                  ? 'border-ocean bg-ocean text-white'
                  : 'border-surface-border bg-white text-ink-secondary hover:bg-surface-canvas',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Danh sách Sinh viên: Card (Mobile) & Table (Desktop) */}
      {pagination.paginatedItems.length === 0 ? (
        <EmptyStateCard
          title="Chưa có sinh viên nào"
          description="Nhấn 'Thêm sinh viên' hoặc đổi bộ lọc tìm kiếm."
        />
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="space-y-2 md:hidden">
            {pagination.paginatedItems.map(({ student, streak }) => (
              <div
                key={student.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-surface-border bg-white p-3.5"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <StudentIdentityBlock
                    student={student}
                    areaName={
                      showAreaName ? areaNameMap[student.areaId] : undefined
                    }
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <StreakBadge streak={streak} />
                    <span className="tabular-nums">
                      Tham gia: {formatDateVN(student.joinDate)}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => openEdit(student)}
                  aria-label={`Sửa ${student.fullName}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden overflow-x-auto rounded-xl border border-surface-border bg-white shadow-sm md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-border bg-surface-canvas text-xs font-bold text-ink-secondary">
                  <th className="px-4 py-3">Sinh viên (Tên – Năm sinh – Trường)</th>
                  <th className="px-4 py-3">Ngày tham gia</th>
                  <th className="px-4 py-3">Streak</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {pagination.paginatedItems.map(({ student, streak }) => (
                  <tr key={student.id} className="hover:bg-ocean-tint/30">
                    <td className="px-4 py-3">
                      <StudentIdentityBlock
                        student={student}
                        areaName={
                          showAreaName ? areaNameMap[student.areaId] : undefined
                        }
                        showInactiveBadge={false}
                      />
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-ink-secondary">
                      {formatDateVN(student.joinDate)}
                    </td>
                    <td className="px-4 py-3">
                      <StreakBadge streak={streak} />
                    </td>
                    <td className="px-4 py-3">
                      {student.isActive ? (
                        <Badge variant="success">Đang sinh hoạt</Badge>
                      ) : (
                        <Badge variant="neutral">
                          Tạm nghỉ
                          {student.inactiveDate
                            ? ` (${formatDateVN(student.inactiveDate)})`
                            : ''}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(student)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Sửa</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <PaginationBar
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalItems={pagination.totalItems}
        totalPages={pagination.totalPages}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
      />

      <StudentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingStudent={editingStudent}
      />
      <BulkImportDialog open={bulkOpen} onOpenChange={setBulkOpen} />
    </div>
  )
}
