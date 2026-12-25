/**
 * Điểm xuất duy nhất cho tầng Repository.
 * Khi chuyển sang Backend (Route Handlers / Server Actions + Prisma),
 * chỉ cần đổi instance xuất ra tại file này mà không sửa bất kỳ component UI nào.
 */

import type { IDataRepository } from '@/repositories/interfaces'
import { LocalStorageRepository } from '@/repositories/localStorageRepo'

export const dataRepository: IDataRepository = new LocalStorageRepository()

export * from '@/repositories/interfaces'
export { SAMPLE_STUDENT_PHONES } from '@/repositories/seedData'
