/**
 * Chuẩn hóa và kiểm tra hợp lệ Số điện thoại Việt Nam.
 * Quy tắc: xóa ký tự thừa, đổi +84 / 84 (độ dài >= 10) về 0..., chỉ giữ 9–11 chữ số.
 */

/**
 * Chuẩn hóa SĐT đầu vào thành chuỗi chữ số sạch bắt đầu bằng `0`.
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim()
  const hasPlus84 = trimmed.startsWith('+84')
  let digits = trimmed.replace(/\D/g, '')

  if (hasPlus84 && digits.startsWith('84')) {
    digits = `0${digits.slice(2)}`
  } else if (digits.startsWith('84') && digits.length >= 10) {
    digits = `0${digits.slice(2)}`
  }

  return digits
}

/**
 * Kiểm tra SĐT sau khi chuẩn hóa có hợp lệ (9–11 chữ số, bắt đầu bằng 0).
 */
export function isValidVietnamPhone(raw: string): boolean {
  const normalized = normalizePhone(raw)
  return /^0\d{8,10}$/.test(normalized)
}
