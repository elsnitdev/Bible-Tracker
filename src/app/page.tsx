"use client";

/**
 * Trang chủ (/) — Cổng Tra Cứu Sinh Viên Công Khai (Read-only & Riêng tư 100%).
 * Sinh viên nhập SĐT để xem tiến độ đọc Kinh Thánh cá nhân mà không cần mật khẩu.
 */

import { useEffect, useState } from "react";
import Image from "next/image";
import logoImg from "../../img/Logo.png";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Lock,
  Phone,
  Search,
  ShieldCheck,
} from "lucide-react";
import { STORAGE_KEYS } from "@/config/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StudentPersonalDashboard } from "@/components/student-portal/StudentPersonalDashboard";
import { useApp } from "@/context/AppContext";
import { isValidVietnamPhone, normalizePhone } from "@/lib/date";
import { SAMPLE_STUDENT_PHONES } from "@/repositories";
import type { Student } from "@/types/domain";

export default function StudentLookupPage() {
  const { db, attendanceMap, today, isReady, lookupStudentByPhone } = useApp();
  const [phoneInput, setPhoneInput] = useState("");
  const [rememberPhone, setRememberPhone] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [foundStudent, setFoundStudent] = useState<Student | null>(null);
  const [foundAreaName, setFoundAreaName] = useState<string | null>(null);

  const performLookup = async (rawPhone: string, shouldRemember: boolean) => {
    setError(null);
    const normalized = normalizePhone(rawPhone);
    if (!isValidVietnamPhone(normalized)) {
      setError(
        "Vui lòng nhập số điện thoại hợp lệ (9–11 chữ số, bắt đầu bằng 0 hoặc +84).",
      );
      return;
    }

    setIsSearching(true);
    try {
      const result = await lookupStudentByPhone(normalized);
      if (result.rateLimited) {
        setError(
          `Bạn đã tra cứu quá nhanh. Vui lòng thử lại sau ${result.retryAfterSeconds ?? 30} giây.`,
        );
        return;
      }
      if (!result.student) {
        setError(
          "Không tìm thấy hồ sơ sinh viên với số điện thoại này. Vui lòng kiểm tra lại hoặc liên hệ Admin khu vực.",
        );
        return;
      }

      setFoundStudent(result.student);
      setFoundAreaName(result.areaName);
      if (typeof window !== "undefined") {
        if (shouldRemember) {
          window.localStorage.setItem(
            STORAGE_KEYS.REMEMBERED_PHONE,
            normalized,
          );
        } else {
          window.localStorage.removeItem(STORAGE_KEYS.REMEMBERED_PHONE);
        }
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Tự động tra cứu nếu thiết bị đã ghi nhớ SĐT
  useEffect(() => {
    if (!isReady || typeof window === "undefined") return;
    const saved = window.localStorage.getItem(STORAGE_KEYS.REMEMBERED_PHONE);
    if (saved) {
      setPhoneInput(saved);
      void performLookup(saved, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady]);

  // Giữ đồng bộ thông tin sinh viên nếu dữ liệu cập nhật
  const liveStudent = foundStudent
    ? (db.students.find((s) => s.id === foundStudent.id) ?? foundStudent)
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(phoneInput, rememberPhone);
  };

  const handleSwitchPhone = () => {
    setFoundStudent(null);
    setFoundAreaName(null);
    setError(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEYS.REMEMBERED_PHONE);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas">
      {/* Top bar đơn giản */}
      <header className="sticky top-0 z-30 border-b border-surface-border bg-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg text-white">
              {/* <BookOpen className="h-5 w-5" /> */}
              <Image
                src={logoImg}
                alt="Logo"
                width={40}
                height={40}
                className="rounded-lg"
              />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-ink-primary">
                Điểm danh đọc NCSS
              </p>
              <p className="text-[11px] text-ink-muted">
                Tra cứu số liệu cá nhân
              </p>
            </div>
          </div>

          <Link
            href="/admin/login"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-ocean-dark hover:bg-ocean-tint"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Quản trị</span>
          </Link>
        </div>
      </header>

      <main className="px-4 py-6">
        {liveStudent ? (
          <StudentPersonalDashboard
            student={liveStudent}
            areaName={foundAreaName}
            today={today}
            attendanceMap={attendanceMap}
            holidays={db.holidays}
            onSwitchPhone={handleSwitchPhone}
          />
        ) : (
          <div className="mx-auto max-w-md space-y-5 pt-4">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-ocean text-white">
                <BookOpen className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-bold text-ink-primary">
                Tra Cứu Tiến Độ Đọc
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Nhập số điện thoại của bạn để xem lịch sử điểm danh và chuỗi đọc
                hằng ngày.
              </p>
            </div>

            <Card>
              <CardContent className="p-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="student-phone"
                      className="block text-sm font-semibold text-ink-primary"
                    >
                      Số điện thoại của bạn
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                      <Input
                        id="student-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="Ví dụ: 0901000001"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="pl-10 tabular-nums"
                      />
                    </div>
                  </div>

                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={rememberPhone}
                      onChange={(e) => setRememberPhone(e.target.checked)}
                      className="h-5 w-5 rounded border-surface-borderStrong accent-ocean"
                    />
                    <span>Ghi nhớ SĐT trên thiết bị này</span>
                  </label>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-red-200 bg-status-dangerSoft p-3 text-sm text-status-danger"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={isSearching || !isReady}
                  >
                    <Search className="h-4 w-4" />
                    <span>
                      {isSearching ? "Đang tra cứu..." : "Xem tiến độ của tôi"}
                    </span>
                  </Button>
                </form>

                {/* Chip SĐT mẫu test nhanh */}
                <div className="mt-5 border-t border-surface-border pt-4">
                  <p className="mb-2 text-xs font-semibold text-ink-muted">
                    Dùng thử nhanh với SĐT mẫu:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_STUDENT_PHONES.map((sample) => (
                      <button
                        key={sample.phone}
                        type="button"
                        onClick={() => {
                          setPhoneInput(sample.phone);
                          void performLookup(sample.phone, rememberPhone);
                        }}
                        className="min-h-[44px] rounded-lg border border-ocean-soft bg-ocean-tint px-3 text-xs font-semibold tabular-nums text-ocean-dark hover:bg-ocean-soft"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-start gap-2 rounded-xl border border-surface-border bg-white p-3.5 text-xs text-ink-secondary">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ocean" />
              <span>
                Dữ liệu tra cứu hoàn toàn <strong>riêng tư</strong> — hệ thống
                chỉ hiển thị kết quả của riêng bạn, không hiển thị thông tin
                người khác.
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
