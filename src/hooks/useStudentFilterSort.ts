'use client'

/**
 * Hook tìm kiếm (Tên, Năm sinh, Trường — KHÔNG tìm/hiển thị SĐT), lọc và sắp xếp sinh viên.
 */

import { useMemo, useState } from 'react'
import { sortStudents, type SortableStudentItem } from '@/lib/domain'
import type { StudentSortKey } from '@/types/domain'

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export function useStudentFilterSort<T extends SortableStudentItem>(
  items: T[],
  defaultSort: StudentSortKey = 'name_asc',
) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortKey, setSortKey] = useState<StudentSortKey>(defaultSort)

  const filteredAndSorted = useMemo(() => {
    const q = normalizeSearchText(searchQuery)
    const filtered = q
      ? items.filter(({ student }) => {
          const haystack = normalizeSearchText(
            `${student.fullName} ${student.birthYear} ${student.school}`,
          )
          return haystack.includes(q)
        })
      : items

    return sortStudents(filtered, sortKey)
  }, [items, searchQuery, sortKey])

  return {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    items: filteredAndSorted,
  }
}
