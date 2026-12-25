# PROJECT BLUEPRINT & AI CODING RULES — Hệ Thống Điểm Danh Đọc Kinh Thánh Hằng Ngày (Next.js)

> **Mục đích tài liệu:** Đây là bản đặc tả kỹ thuật, nghiệp vụ, giao diện và bộ **Coding Rules** đầy đủ để AI (hoặc lập trình viên) xây dựng lại **y nguyên 100%** dự án *Bible Reading Tracker* bằng **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui**, đảm bảo cấu trúc code có **khả năng tái sử dụng cao (High Reusability)** và **liên kết rõ ràng, dễ truy vết (Clear Traceable Linkage)**.

---

## 1. Tổng Quan Dự Án & Tech Stack Mục Tiêu

* **Tên hệ thống:** Điểm Danh Đọc Kinh Thánh Hằng Ngày (Bible Reading Tracker Web).
* **Thiết bị ưu tiên số 1:** **Mobile-First** (người dùng và Admin sử dụng chủ yếu trên điện thoại `375px–430px` bằng 1 tay), responsive mượt lên Tablet và Desktop (`md: 768px`, `lg: 1024px+`).
* **Ngôn ngữ hiển thị:** 100% Tiếng Việt (font `Be Vietnam Pro`).
* **Tech Stack mục tiêu:**
  * **Framework:** Next.js 15+ (**App Router**), React 18/19, TypeScript (`strict: true`).
  * **Styling & UI:** Tailwind CSS + `shadcn/ui` (Radix UI primitives) + `lucide-react` + `recharts`.
  * **Tầng dữ liệu (Data Adapter):** Tách biệt hoàn toàn qua Repository/Service Interface. Giai đoạn đầu chạy trên `LocalStorageRepository` (kèm dữ liệu mẫu đầy đủ), sau này chỉ cần thay bằng `PrismaRepository` / `ApiRepository` (Route Handlers / Server Actions + PostgreSQL) **mà không sửa bất kỳ component UI nào**.

---

## 2. Phân Quyền & 3 Vai Trò (RBAC)

| Vai trò | Cách đăng nhập / truy cập | Phạm vi quyền hạn |
| :--- | :--- | :--- |
| **`SUPER_ADMIN`** | Đăng nhập bằng `username` + `password` tại `/admin/login` | Quản lý danh sách **Khu vực (`Area`)**, tạo/sửa/khóa/reset mật khẩu tài khoản **Admin khu vực**, cấu hình ngày nghỉ toàn hệ thống (`areaId = null`), xem thống kê tổng hợp & so sánh các Khu vực, và có thể trực tiếp quản lý sinh viên / điểm danh ở mọi Khu vực. |
| **`ADMIN` (Admin khu vực)** | Đăng nhập bằng `username` + `password` tại `/admin/login` | **Giới hạn nghiêm ngặt trong `areaId` được giao:** chủ động thêm/sửa/tạm ngưng Sinh viên của khu vực mình, điểm danh hằng ngày/tuần, thêm/xóa ngày nghỉ riêng của khu vực mình, xem thống kê & xuất Excel của khu vực mình. |
| **Sinh viên (`Public Lookup`)** | Mở trang chủ `/` và nhập **Số điện thoại (`SĐT`)** (không cần mật khẩu, có tùy chọn *"Ghi nhớ SĐT trên thiết bị này"*) | **Read-only & Riêng tư 100%:** Chỉ xem trạng thái hôm nay, tiến độ Tuần/Tháng, chuỗi `Streak` và lịch sử điểm danh của **chính bản thân mình**. Tuyệt đối **KHÔNG** hiển thị tỉ lệ trung bình nhóm hay bảng xếp hạng người khác. |

### Quy tắc bảo vệ tra cứu SĐT
* Chuẩn hóa tự động mọi SĐT đầu vào & khi lưu: xóa khoảng trắng/dấu gạch/dấu chấm, chuyển đầu `+84` hoặc `84` (độ dài $\ge 10$) về `0...`, chỉ giữ chữ số (`9–11` số).
* Ràng buộc `UNIQUE(phone)` trên toàn hệ thống.
* Có cơ chế giới hạn tần suất tra cứu (**Rate Limit / Throttle**: tối đa 20 lần/phút) để chống dò quét SĐT hàng loạt.

---

## 3. Mô Hình Dữ Liệu (TypeScript Domain Types)

Định nghĩa tập trung duy nhất tại `src/types/domain.ts`:

```ts
export type Role = 'SUPER_ADMIN' | 'ADMIN'

export interface Area {
  id: string
  name: string
  description: string
  isActive: boolean
  createdAt: string
}

export interface AdminUser {
  id: string
  username: string
  password: string // Hash khi nối Backend thật
  fullName: string
  role: Role
  areaId: string | null
  isActive: boolean
  createdAt: string
}

export interface AuthSession {
  adminId: string
  username: string
  fullName: string
  role: Role
  areaId: string | null
}

export interface Student {
  id: string
  fullName: string
  phone: string          // Chỉ dùng cho sinh viên tra cứu, KHÔNG hiển thị trong danh sách quản trị
  birthYear: number      // 1980..2015 — dùng hiển thị & sắp xếp theo Tuổi
  school: string         // Trường đang theo học — hiển thị cùng Tên & Năm sinh
  areaId: string
  joinDate: string       // YYYY-MM-DD (GMT+7) — mẫu số % tính từ ngày này
  isActive: boolean
  inactiveDate: string | null // YYYY-MM-DD — soft deactivate, bảo toàn lịch sử thống kê cũ
  note?: string
  createdAt: string
}

export interface AttendanceRecord {
  id: string
  studentId: string
  readingDate: string    // YYYY-MM-DD (GMT+7). Ràng buộc UNIQUE(studentId, readingDate)
  isRead: boolean
  updatedByAdminId: string
  updatedAt: string
}

export interface Holiday {
  id: string
  holidayDate: string    // YYYY-MM-DD
  title: string
  areaId: string | null  // null = toàn hệ thống; có giá trị = riêng khu vực đó
  createdByAdminId: string
  createdAt: string
}

export interface MonthWeek {
  weekNumber: number     // 1, 2, 3, 4, (5), (6)
  label: string          // "Tuần 1"
  dateRangeLabel: string // "01/12 – 06/12"
  startDate: string      // YYYY-MM-DD
  endDate: string        // YYYY-MM-DD
  days: string[]         // Toàn bộ các ngày trong tháng thuộc tuần này
  activeDays: string[]   // Chỉ Thứ 2 – Thứ 7
  calendarSlots: (string | null)[] // Luôn dài 7 phần tử: [T2, T3, T4, T5, T6, T7, CN]
}
```

---

## 4. Logic Nghiệp Vụ Cốt Lõi (Bắt Buộc Chính Xác 100%)

### 4.1. Trục Thời Gian & Múi Giờ
* Quản lý thuần theo **Năm → Tháng → Tuần thứ mấy của tháng (`Tuần 1, 2, 3, 4, [5]`) → Ngày**. **Không** quản lý tên sách hay chương Kinh Thánh.
* **Chia Tuần trong tháng:** Chia theo tuần lịch **Thứ Hai – Chủ Nhật** thực tế nằm trong tháng đó.
* **Múi giờ chuẩn:** Toàn bộ ngày điểm danh lưu chuỗi `YYYY-MM-DD` theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, `GMT+7`). Mọi phép cộng/trừ ngày và xác định thứ trong tuần dùng `Date.UTC(y, m - 1, d, 12, 0, 0)` để tuyệt đối không lệch ngày do DST/timezone trình duyệt.

### 4.2. Quy Tắc Ngày Nghỉ & Điểm Danh
* **2 trạng thái tối giản:** `Đã đọc` (`isRead = true`) và `Chưa đọc` (`isRead = false`). Thao tác **UPSERT** 1 chạm theo cặp `(studentId, readingDate)`. Cho phép Admin quay lại các ngày trước để cập nhật bù; **không** cho điểm danh ngày tương lai (`> today`).
* **Ngày nghỉ không tính điểm danh (`OffDay`):**
  1. **Chủ Nhật hằng tuần** mặc định nghỉ cố định (mỗi tuần tiêu chuẩn tính 6 ngày: `Thứ Hai – Thứ Bảy`).
  2. **Ngày nghỉ lễ tùy chỉnh (`Holiday`):** Do Super Admin đánh dấu toàn hệ thống (`areaId = null`) hoặc Admin khu vực đánh dấu riêng khu vực mình (`areaId = area.id`).
* Ngày nghỉ **không tính vào mẫu số tỉ lệ (%)** và **không làm đứt chuỗi đọc liên tiếp (`Streak`)**.

### 4.3. Công Thức Tính Toán (Single Source of Truth)
1. **Tập ngày hợp lệ (`ValidDays`)** của sinh viên `S` trong khoảng `[startDate, endDate]`:
   * `effectiveStart = max(startDate, S.joinDate)`
   * `effectiveEnd = min(endDate, today, S.isActive ? today : (S.inactiveDate || today))`
   * Gồm các ngày `d` trong `[effectiveStart, effectiveEnd]` mà `isOffDay(d, S.areaId, holidays) === false`.
2. **Tỉ lệ đọc (%):**
   * `rate = validDays.length > 0 ? Math.round((readDays / validDays.length) * 1000) / 10 : null` (1 chữ số thập phân; `null` hiển thị `—`).
3. **Current Streak (Chuỗi hiện tại thông minh):**
   * Duyệt ngược trên `ValidDays` từ `S.joinDate` đến `today`:
   * Nếu ngày cuối cùng là `today` và `today` **chưa điểm danh**, **bỏ qua `today`** (giữ nguyên chuỗi tính đến ngày hợp lệ liền trước để sinh viên không bị tụt về 0 khi Admin chưa điểm danh trong ngày!). Đếm liên tiếp các ngày `isRead === true`.
4. **Best Streak (Kỷ lục cá nhân):** Chuỗi ngày `isRead === true` liên tiếp dài nhất trên toàn bộ `ValidDays`.
5. **Cảnh báo cần khích lệ (`consecutiveMissedDays >= 3`):**
   * Chỉ áp dụng cho sinh viên `isActive === true`.
   * Nếu hôm nay đã đọc $\rightarrow$ `0`. Ngược lại, bỏ qua `today` (nếu hôm nay chưa kết thúc) và đếm ngược số ngày hợp lệ liên tiếp gần nhất có `isRead === false`.
6. **3 Ngưỡng tỉ lệ đọc trong Period (`≥ 50%`, `≥ 70%`, `≥ 80%`):**
   * Trên tập sinh viên có `validDays > 0` trong khoảng `[periodStart, periodEnd]`:
   * Đếm số sinh viên có `rate >= 50`, `rate >= 70`, `rate >= 80` và tính tỉ lệ `%` trên `eligibleTotal`.
7. **Sắp xếp (`Sort`) chuẩn Tiếng Việt:**
   * Theo **Chữ cái (Tên gọi)**: tách từ cuối cùng của `fullName` rồi so sánh `localeCompare(..., 'vi')`, nếu trùng thì so sánh toàn bộ `fullName`.
   * Theo **Tuổi**: `Tuổi (Trẻ → Lớn)` = `birthYear` giảm dần; `Tuổi (Lớn → Trẻ)` = `birthYear` tăng dần.
   * Theo **Streak**: `Streak (Cao → Thấp)` / `(Thấp → Cao)`.
   * Riêng trang Thống kê có thêm **Tỉ lệ (%) Cao → Thấp / Thấp → Cao**.
8. **Xuất báo cáo Excel/CSV:** Sinh file CSV có tiền tố **UTF-8 BOM (`\uFEFF`)** để mở trực tiếp trên Microsoft Excel Windows không lỗi font tiếng Việt.

---

## 5. Thiết Kế Giao Diện & Quy Chuẩn UI/UX Bắt Buộc

### 5.1. Luật Màu Sắc (Nghiêm Ngặt)
* **Tông chủ đạo duy nhất:** **Xanh biển (`Ocean Blue`) & Trắng (`White`)** phẳng, sạch sẽ, độ tương phản cao:
  * Primary Ocean Blue: `#0284C7` (hover `#0369A1`, dark `#075985`, soft `#E0F2FE`, tint `#F0F9FF`).
  * Surfaces: Card `#FFFFFF`, Page canvas `#F8FAFC`, Borders `#E2E8F0` / `#CBD5E1`, Text `#0F172A` / `#475569` / `#64748B`.
  * Semantic status phẳng: Xanh lá `#16A34A` / `#DCFCE7` (*Đã đọc*, *≥ 80%*), Đỏ `#DC2626` / `#FEE2E2` (*Chưa đọc / Cảnh báo*), Vàng cam `#D97706` / `#FEF3C7` (*Ngày nghỉ / Streak*), Xanh biển sáng `#38BDF8` (*ngưỡng ≥ 50%*).
* **CẤM TUYỆT ĐỐI:**
  * **KHÔNG** dùng bất kỳ hiệu ứng **Gradient** nào (`bg-gradient-*`, `linear-gradient`).
  * **KHÔNG** dùng bất kỳ tông **Màu Tím** nào (`purple-*`, `violet-*`, `indigo-*`, `fuchsia-*`).

### 5.2. Chuẩn Mobile-First (`375px–430px`)
* Mọi nút bấm, ô chọn, ô tích trong bảng tuần tối thiểu **`44×44px`** (`min-h-[44px] min-w-[44px]`).
* Ô `<input>` dùng `text-base` (16px) trên mobile để tránh iOS Safari tự zoom.
* Dùng `tabular-nums` cho toàn bộ số liệu %, ngày tháng, năm sinh, streak.
* **Quy tắc hiển thị danh sách sinh viên:** Trong mọi danh sách (Sinh viên, Điểm danh, Thống kê, Cảnh báo) **KHÔNG hiển thị Số điện thoại**, thay vào đó luôn hiển thị rõ **`Họ và tên` – `Năm sinh` – `Trường đang theo học`**. (SĐT chỉ xuất hiện trong form Thêm/Sửa sinh viên để phục vụ sinh viên tra cứu).
* **Phân trang (`Pagination`):** Mọi danh sách sinh viên (Sinh viên, Điểm danh, Bảng chi tiết Thống kê) đều có phân trang (`10 / 20 / 30` dòng mỗi trang, mặc định `10`), tự động reset về Trang 1 khi đổi tìm kiếm, lọc, khu vực hoặc sắp xếp.
* **Điều hướng Admin:**
  * Mobile (`< lg`): Header mỏng dính trên (`h-14`) + **Bottom Tab Bar cố định dưới cùng (`h-16` + safe-area)** gồm 4 tab cho Area Admin (`Điểm danh`, `Thống kê`, `Sinh viên`, `Ngày nghỉ`) và 5 tab cho Super Admin (+ `Hệ thống`).
  * Desktop (`lg+`): Left Sidebar cố định (`w-64`).

---

## 6. Danh Sách Màn Hình & Routing (Next.js App Router)

| Route | Mô tả chức năng chính |
| :--- | :--- |
| `/` | **Cổng Tra Cứu Sinh Viên:** Nhập SĐT (+ ghi nhớ SĐT + chip SĐT mẫu test nhanh) $\rightarrow$ Dashboard cá nhân riêng tư 100%: Banner trạng thái hôm nay, 4 thẻ KPI (Tháng này, Chuỗi liên tiếp, Tuần này, Tổng tích lũy), Lịch tháng 7 cột trực quan (chạm ngày xem chi tiết), Chi tiết từng tuần trong tháng (T2–T7). |
| `/admin/login` | **Đăng nhập Quản trị:** Form `username + password` kèm nút đăng nhập nhanh tài khoản mẫu (`superadmin`, `adminkv1`, `adminkv2`, pass `123456`). |
| `/admin/attendance` | **Điểm Danh:** Thanh chọn Tuần/Tháng (`Tuần X · Tháng Y`) + 2 chế độ: **(1) Theo Ngày** (dải 6 nút T2–T7, nút *Đánh dấu ngày nghỉ*, thanh tiến độ ngày, nút *Đánh dấu tất cả*, tìm kiếm, bộ lọc Chưa đọc/Đã đọc, **Sort**, thẻ sinh viên chạm 1 lần hiển thị Tên/Năm sinh/Trường, **Phân trang**); **(2) Bảng Tuần (T2–T7)** (cột tên ghim cố định bên trái, ô chạm `44×44px`, cột `% Tuần`, dòng tổng, **Sort**, **Phân trang**). |
| `/admin/analytics` | **Thống Kê & Báo Cáo:** **(1) Bộ chọn Period** (`Từ tháng – Đến tháng + Năm` kèm nút nhanh *Tháng hiện tại*, *Tháng 2 – Tháng 5*, *3 tháng gần nhất*, *Từ đầu năm*); **(2) 3 Thanh Loading Ngang riêng biệt** cho số SV đọc `≥ 50%`, `≥ 70%`, `≥ 80%` có **Selection** chọn xem cả 3 hoặc riêng từng mức (đồng bộ lọc danh sách bên dưới); **(3) 4 thẻ KPI**; **(4) Biểu đồ cột phẳng** (theo Tuần nếu xem 1 tháng, theo Tháng nếu xem nhiều tháng); **(5) So sánh Khu vực** (Super Admin); **(6) Khối Cảnh báo vắng ≥ 3 ngày**; **(7) Bảng chi tiết sinh viên** (Tên – Năm sinh – Trường, **Sort**, Filter tabs, **Phân trang**) + nút **Xuất Excel/CSV**. |
| `/admin/students` | **Quản Lý Sinh Viên:** Tìm kiếm (Tên, Năm sinh, Trường), **Sort** (Tên, Tuổi, Streak), lọc Trạng thái (Đang sinh hoạt / Tạm nghỉ / Tất cả), danh sách dạng Card (mobile) / Table (desktop) hiển thị `Tên – Năm sinh – Trường` (ẩn SĐT), **Phân trang**, Modal Thêm/Sửa (có Năm sinh, Trường, SĐT, Ngày tham gia, chuyển Tạm nghỉ không xóa cứng) và Modal **Nhập nhanh nhiều SV**. |
| `/admin/holidays` | **Quản Lý Ngày Nghỉ Lễ:** Banner giải thích Chủ Nhật nghỉ mặc định, thêm/xóa ngày nghỉ lễ (toàn hệ thống cho Super Admin, riêng khu vực cho Area Admin). |
| `/admin/system` | **Quản Trị Hệ Thống (`SUPER_ADMIN` only):** 2 tab quản lý **Khu vực (`Areas`)** và **Tài khoản Admin (`Admins`)** (tạo mới, gán khu vực, đổi mật khẩu, khóa/mở tài khoản) + nút Khôi phục dữ liệu mẫu. |

---

## 7. Cấu Trúc Thư Mục Khuyến Nghị Cho Next.js (App Router)

```text
src/
├── app/
│   ├── layout.tsx                   # Root layout (Font Be Vietnam Pro, AppProvider, Toaster)
│   ├── globals.css                  # Tailwind + Ocean Blue & White CSS variables
│   ├── page.tsx                     # Public Student Lookup Portal (/)
│   └── admin/
│       ├── login/page.tsx           # Admin Login
│       └── (protected)/
│           ├── layout.tsx           # AdminShell (Mobile Bottom Tab + Desktop Sidebar + Auth Guard)
│           ├── attendance/page.tsx  # Điểm danh Theo Ngày & Bảng Tuần
│           ├── analytics/page.tsx   # Thống kê Period & 3 thanh ngưỡng
│           ├── students/page.tsx    # Quản lý Sinh viên
│           ├── holidays/page.tsx    # Quản lý Ngày nghỉ lễ
│           └── system/page.tsx      # Super Admin (Areas & Admins)
├── types/
│   └── domain.ts                    # Toàn bộ TypeScript interfaces & types (Single Source of Truth)
├── config/
│   └── constants.ts                 # Ngưỡng đọc (50/70/80), sort options, storage keys, preset periods
├── lib/
│   ├── cn.ts                        # clsx + tailwind-merge
│   ├── date/                        # Pure date utilities (GMT+7, getWeeksOfMonth, normalizePhone)
│   ├── domain/                      # Pure business engines (statsEngine, streakEngine, thresholdEngine, studentSorter)
│   └── export/                      # csvExporter.ts (UTF-8 BOM)
├── repositories/
│   ├── interfaces.ts                # DataRepository contract (async CRUD interface)
│   ├── localStorageRepo.ts          # Implementation chạy trên localStorage (giai đoạn Frontend)
│   ├── seedData.ts                  # Dữ liệu mẫu 2 khu vực, 36 SV (có năm sinh, trường, lịch sử cả năm)
│   └── index.ts                     # Export active repository (đổi 1 dòng để chuyển sang API/Prisma)
├── hooks/
│   ├── usePagination.ts             # Hook phân trang tái sử dụng (auto-reset trang 1 khi deps đổi)
│   ├── useStudentFilterSort.ts      # Hook tìm kiếm + lọc + sắp xếp (Tên/Tuổi/Streak/Tỉ lệ)
│   ├── usePeriodRange.ts            # Hook quản lý khoảng thời gian Từ tháng – Đến tháng + preset
│   └── useAttendanceActions.ts      # Hook xử lý toggle/batch điểm danh kèm toast & guard
├── context/
│   └── AppContext.tsx               # State toàn cục (db, attendanceMap, session, selectedAreaId, toast)
└── components/
    ├── ui/                          # shadcn/ui primitives (Button, Card, Input, Select, Dialog, Badge, Switch...)
    └── shared/                      # Shared domain components tái sử dụng xuyên suốt các trang:
        ├── PaginationBar.tsx        # Thanh phân trang chuẩn mobile
        ├── SortSelect.tsx           # Dropdown sắp xếp tái sử dụng
        ├── StudentIdentityBlock.tsx # Hiển thị chuẩn: Tên + Năm sinh + Trường (KHÔNG hiện SĐT)
        ├── ThresholdLoadingBars.tsx # Khối 3 thanh ngang >=50%, >=70%, >=80% kèm Selection
        ├── PeriodSelectorCard.tsx   # Bộ chọn Từ tháng – Đến tháng + preset nhanh
        ├── StatusBadge.tsx          # Badge trạng thái Đã đọc / Chưa đọc / Nghỉ / Tỉ lệ %
        └── EmptyStateCard.tsx       # Trạng thái rỗng thống nhất
```

---

## 8. BỘ QUY TẮC CODE BẮT BUỘC CHO AI (CODING RULES)

> **Chỉ thị bắt buộc cho AI khi sinh code cho dự án Next.js này:** Mọi file, function và component được viết ra **BẮT BUỘC** phải tuân thủ nghiêm ngặt 7 quy tắc dưới đây để đảm bảo **tính tái sử dụng cao** và **liên kết kiến trúc rõ ràng**.

### Rule 1 — Kiến Trúc Phân Tầng Một Chiều (Strict One-Way Dependency Flow)
Luồng phụ thuộc (`import`) chỉ được phép đi theo **1 chiều duy nhất**, tuyệt đối cấm phụ thuộc vòng (`circular dependency`):

```mermaid
flowchart LR
    Types["1. types & config"] --> Lib["2. lib (Pure Functions)"]
    Lib --> Repo["3. repositories (Data Layer)"]
    Repo --> Hooks["4. hooks & context"]
    Hooks --> Shared["5. components/shared & ui"]
    Shared --> Pages["6. app/* (Pages)"]
```

* **Cấm:** `lib/` tuyệt đối **KHÔNG** import `react`, `next/*`, `localStorage`, `window`, hay `components/`. Mọi hàm trong `lib/` phải là **Pure Function** (cùng input $\rightarrow$ luôn trả về cùng output, dễ viết unit test và chạy được trên cả Next.js Server Component lẫn Client Component).
* **Cấm:** `app/*/page.tsx` tuyệt đối **KHÔNG** đọc/ghi `localStorage` trực tiếp và **KHÔNG** tự viết lại công thức tính `%`, `Streak`, hay `ValidDays`. Mọi thao tác dữ liệu phải đi qua `repositories/`, mọi phép tính phải gọi từ `lib/domain/`.

### Rule 2 — Một Nguồn Sự Thật Duy Nhất Cho Nghiệp Vụ (Single Source of Truth & DRY)
* **Không bao giờ nhân bản logic giữa các trang:**
  * Logic hiển thị thông tin sinh viên (`Tên – Năm sinh – Trường`, ẩn SĐT) chỉ viết **1 lần** ở `components/shared/StudentIdentityBlock.tsx` rồi tái sử dụng ở *Trang Sinh viên*, *Điểm danh*, *Thống kê*, *Cảnh báo*.
  * Logic phân trang chỉ viết **1 lần** ở `hooks/usePagination.ts` + `components/shared/PaginationBar.tsx` (nhận Generic `<T>(items: T[], deps: unknown[])`).
  * Logic sắp xếp (Tên tiếng Việt, Tuổi, Streak, Tỉ lệ) chỉ viết **1 lần** ở `lib/domain/studentSorter.ts` + `components/shared/SortSelect.tsx`.
  * Logic tính ngưỡng `≥ 50%`, `≥ 70%`, `≥ 80%` chỉ viết **1 lần** ở `lib/domain/thresholdEngine.ts` và hiển thị qua `components/shared/ThresholdLoadingBars.tsx`.

### Rule 3 — Thiết Kế Function Nhỏ Gọn, Tham Số Hóa & Generic (High Reusability)
* Mỗi function chỉ làm **1 nhiệm vụ rõ ràng** (Single Responsibility), lý tưởng $\le 40$ dòng code.
* Ưu tiên truyền tham số tường minh (ví dụ truyền `today: string` thay vì gọi `new Date()` ẩn bên trong hàm tính toán) để hàm tái sử dụng được cho mọi mốc thời gian và test tất định.
* Các helper xử lý danh sách (`sortStudents<T>`, `paginate<T>`, `groupBy<T>`) phải dùng **TypeScript Generics** với ràng buộc kiểu rõ ràng (`T extends { student: Student }`), không dùng `any`.
* Mỗi module công khai (`lib/domain/*`, `hooks/*`, `repositories/*`) phải có **JSDoc ngắn gọn bằng tiếng Việt** nêu rõ: *Mục đích*, *Input/Output*, và *Nơi sử dụng / Quy tắc liên quan*.

### Rule 4 — Hợp Đồng Dữ Liệu Tách Rời Storage (Repository Pattern)
* Định nghĩa interface `IDataRepository` trong `src/repositories/interfaces.ts` với tất cả các phương thức trả về `Promise<...>` (kể cả khi đang đọc từ `localStorage`).
* `AppContext` và các custom hooks chỉ giao tiếp với `IDataRepository`, không biết bên dưới là `localStorage` hay `PostgreSQL/Prisma`.
* Khi chuyển sang Backend Next.js (Route Handlers / Server Actions + Prisma), chỉ tạo file `src/repositories/apiRepo.ts` implement đúng `IDataRepository` và đổi export tại `src/repositories/index.ts`.

### Rule 5 — Ranh Giới Server / Client Rõ Ràng Trong Next.js App Router
* Đánh dấu `'use client'` **chỉ ở những component thực sự cần tương tác trình duyệt** (hooks, event handlers, Recharts, dialogs, localStorage).
* Tách file page lớn thành các **feature sub-components** rõ ràng (VD: `AttendanceDayView.tsx`, `AttendanceWeekMatrix.tsx`, `AnalyticsPeriodHeader.tsx`, `StudentFormDialog.tsx`) — mỗi file UI không vượt quá ~250–300 dòng để dễ đọc và bảo trì.

### Rule 6 — Kỷ Luật Liên Kết & Đặt Tên Nhất Quán (Clear Traceability)
* **Naming Convention thống nhất toàn dự án:**
  * Pure calculators: `calculate*` (`calculateStudentPeriodStats`, `calculatePeriodThresholds`, `calculateStudentStreaks`).
  * Pure checkers/predicates: `is*` / `get*` (`isOffDay`, `isStudentEligibleOnDate`, `getWeeksOfMonth`).
  * Custom hooks: `use*` (`usePagination`, `useStudentFilterSort`, `usePeriodRange`).
  * Repository mutations: `create*`, `update*`, `upsert*`, `delete*`, `toggle*`, `batchSet*`.
* **Barrel Exports có kiểm soát:** Mỗi thư mục domain (`lib/domain`, `hooks`, `components/shared`) có thể export rõ các hàm public để dễ truy vết mối liên kết giữa Trang $\rightarrow$ Hook $\rightarrow$ Domain Engine $\rightarrow$ Repository.
* **Typed Props & Callbacks:** Mọi component đều khai báo `interface <Name>Props` rõ ràng ngay đầu file; truyền callback dạng ngữ nghĩa (`onSelectThreshold`, `onToggleStudent`, `onPageChange`) thay vì truyền trực tiếp `setState` thô khi component là shared component.

### Rule 7 — Kiểm Tra Chéo Trước Khi Hoàn Tất (Verification Checklist Cho AI)
Trước khi báo hoàn thành dự án Next.js, AI phải tự rà soát:
1. `npm run build` (`next build` + TypeScript strict check) **0 lỗi, 0 warning nghiêm trọng**.
2. Grep toàn bộ `src/` đảm bảo **0 kết quả** cho `gradient`, `purple`, `violet`, `indigo`, `fuchsia`.
3. Kiểm tra không có số điện thoại nào hiển thị trong danh sách Sinh viên, Điểm danh, Thống kê hay Cảnh báo.
4. Kiểm tra responsive ở chiều rộng `375px` (không tràn ngang trang, touch target $\ge 44px$, Bottom Tab Bar không che mất nút phân trang cuối trang).
5. Kiểm tra đủ các luồng nghiệp vụ: tra cứu SĐT riêng tư 100%, điểm danh 1 chạm + bảng tuần, đánh dấu ngày nghỉ không đứt Streak, lọc thống kê `Period` (VD: `Tháng 2 – Tháng 5`) + chọn lọc 3 thanh loading `≥ 50% / ≥ 70% / ≥ 80%`, Sort (Tên/Tuổi/Streak), Phân trang, và Xuất Excel/CSV không lỗi font tiếng Việt.
