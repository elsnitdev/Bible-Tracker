import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Gộp và chuẩn hóa danh sách class Tailwind CSS, loại bỏ xung đột class.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
