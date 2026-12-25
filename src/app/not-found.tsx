import Link from 'next/link'
import { BookOpen } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-canvas px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ocean text-white">
        <BookOpen className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-ink-primary">
        Không tìm thấy trang
      </h1>
      <p className="mt-2 max-w-sm text-sm text-ink-secondary">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-ocean px-5 text-sm font-semibold text-white hover:bg-ocean-hover"
      >
        Về trang tra cứu sinh viên
      </Link>
    </div>
  )
}
