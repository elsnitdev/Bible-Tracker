"use client";

/**
 * Khung giao diện quản trị (AdminShell) kèm Auth Guard:
 * - Mobile (< lg): Sticky top header (h-14) + Bottom Tab Bar cố định (h-16 + safe-area) 4 hoặc 5 tab.
 * - Desktop (lg+): Left Sidebar cố định (w-64).
 */
import Image from "next/image";
import logoImg from "../../../../img/Logo.png";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarOff,
  CheckSquare,
  LogOut,
  MapPin,
  Settings,
  Users,
} from "lucide-react";
import { Select } from "@/components/ui/select";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/cn";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  superAdminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin/attendance",
    label: "Điểm danh",
    shortLabel: "Điểm danh",
    icon: CheckSquare,
  },
  {
    href: "/admin/analytics",
    label: "Thống kê & Báo cáo",
    shortLabel: "Thống kê",
    icon: BarChart3,
  },
  {
    href: "/admin/students",
    label: "Quản lý Sinh viên",
    shortLabel: "Sinh viên",
    icon: Users,
  },
  {
    href: "/admin/holidays",
    label: "Ngày nghỉ lễ",
    shortLabel: "Ngày nghỉ",
    icon: CalendarOff,
  },
  {
    href: "/admin/system",
    label: "Quản trị Hệ thống",
    shortLabel: "Hệ thống",
    icon: Settings,
    superAdminOnly: true,
  },
];

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { db, session, isReady, selectedAreaId, setSelectedAreaId, logout } =
    useApp();

  useEffect(() => {
    if (isReady && !session) {
      router.replace("/admin/login");
    }
  }, [isReady, session, router]);

  if (!isReady || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-canvas text-sm text-ink-secondary">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.superAdminOnly || session.role === "SUPER_ADMIN",
  );

  const currentAreaName =
    session.role === "ADMIN"
      ? (db.areas.find((a) => a.id === session.areaId)?.name ??
        "Khu vực của tôi")
      : selectedAreaId === "ALL"
        ? "Tất cả khu vực"
        : (db.areas.find((a) => a.id === selectedAreaId)?.name ?? "Khu vực");

  const handleLogout = async () => {
    await logout();
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-screen bg-surface-canvas lg:flex">
      {/* Desktop Left Sidebar (w-64) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-surface-border lg:bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-surface-border px-5">
          {/* <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ocean text-white">
            <BookOpen className="h-5 w-5" />
          </div> */}
          <Image
            src={logoImg}
            alt="Logo"
            width={40}
            height={40}
            className="rounded-lg"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold text-ink-primary">
              Bible Tracker
            </p>
            <p className="truncate text-xs text-ink-muted">
              {session.role === "SUPER_ADMIN" ? "Super Admin" : "Admin Khu vực"}
            </p>
          </div>
        </div>

        {/* Chọn khu vực cho Super Admin */}
        <div className="border-b border-surface-border p-4">
          <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-ink-muted">
            <MapPin className="h-3.5 w-3.5 text-ocean" />
            Phạm vi dữ liệu
          </p>
          {session.role === "SUPER_ADMIN" ? (
            <Select
              aria-label="Chọn khu vực xem dữ liệu"
              value={selectedAreaId}
              onChange={(e) => setSelectedAreaId(e.target.value)}
              className="text-sm"
            >
              <option value="ALL">Tất cả khu vực</option>
              {db.areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
          ) : (
            <div className="rounded-lg bg-ocean-tint px-3 py-2 text-xs font-semibold text-ocean-dark">
              {currentAreaName}
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-ocean text-white"
                    : "text-ink-secondary hover:bg-surface-canvas hover:text-ink-primary",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-surface-border p-4">
          <div className="mb-2">
            <p className="truncate text-sm font-bold text-ink-primary">
              {session.fullName}
            </p>
            <p className="truncate text-xs text-ink-muted">
              @{session.username}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-surface-borderStrong bg-white px-2 text-xs font-semibold text-ink-secondary hover:bg-surface-canvas"
            >
              Trang SV
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-2 text-xs font-semibold text-status-danger hover:bg-status-dangerSoft"
            >
              <LogOut className="h-4 w-4" />
              <span>Thoát</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Mobile Top Sticky Header (h-14) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-surface-border bg-white px-3 lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ocean text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            {session.role === "SUPER_ADMIN" ? (
              <Select
                aria-label="Chọn khu vực"
                value={selectedAreaId}
                onChange={(e) => setSelectedAreaId(e.target.value)}
                className="min-h-[40px] max-w-[190px] py-1 text-xs font-semibold"
              >
                <option value="ALL">Tất cả khu vực</option>
                {db.areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </Select>
            ) : (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-xs font-bold text-ink-primary">
                  {currentAreaName}
                </p>
                <p className="truncate text-[11px] text-ink-muted">
                  {session.fullName}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Đăng xuất"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink-secondary hover:bg-status-dangerSoft hover:text-status-danger"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </header>

        {/* Nội dung chính — pb-24 trên mobile để Bottom Tab Bar không che nút phân trang */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-4 pb-24 sm:px-5 lg:py-6 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (h-16 + safe-area) */}
      <nav
        aria-label="Điều hướng chính"
        className="safe-area-bottom fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-white lg:hidden"
      >
        <div
          className={cn(
            "grid h-16",
            visibleNav.length === 5 ? "grid-cols-5" : "grid-cols-4",
          )}
        >
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
                  isActive ? "text-ocean" : "text-ink-muted",
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
