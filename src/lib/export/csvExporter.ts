/**
 * Bộ tạo nội dung CSV kèm tiền tố UTF-8 BOM (\uFEFF)
 * giúp mở trực tiếp trên Microsoft Excel Windows không lỗi font tiếng Việt.
 */

const UTF8_BOM = '\uFEFF'

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Sinh chuỗi CSV hoàn chỉnh kèm UTF-8 BOM.
 */
export function buildCsvContent(
  headers: string[],
  rows: (string | number | null | undefined)[][],
): string {
  const headerLine = headers.map(escapeCsvCell).join(',')
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','))
  return `${UTF8_BOM}${[headerLine, ...bodyLines].join('\r\n')}`
}
