"use client";

/**
 * Dashboard cá nhân riêng tư 100% dành cho sinh viên sau khi tra cứu bằng SĐT.
 * TUYỆT ĐỐI KHÔNG hiển thị tỉ lệ trung bình nhóm hay bảng xếp hạng người khác.
 */

import { useMemo, useState } from "react";
import {
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  LogOut,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  ACTIVE_WEEKDAY_LABELS,
  WEEKDAY_SHORT_LABELS,
} from "@/config/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import {
  findWeekNumberForDate,
  formatDateVN,
  formatShortDateVN,
  getMonthDateBounds,
  getWeeksOfMonth,
  parseDateParts,
} from "@/lib/date";
import {
  buildAttendanceKey,
  calculateStudentPeriodStats,
  calculateStudentStreaks,
  getHolidayForDate,
  isOffDay,
  isSunday,
} from "@/lib/domain";
import type { AttendanceMap, Holiday, Student } from "@/types/domain";

export interface StudentPersonalDashboardProps {
  student: Student;
  areaName: string | null;
  today: string;
  attendanceMap: AttendanceMap;
  holidays: Holiday[];
  onSwitchPhone: () => void;
}

type DayCellStatus = "READ" | "UNREAD" | "OFF" | "FUTURE" | "BEFORE_JOIN";

export function StudentPersonalDashboard({
  student,
  areaName,
  today,
  attendanceMap,
  holidays,
  onSwitchPhone,
}: StudentPersonalDashboardProps) {
  const todayParts = useMemo(() => parseDateParts(today), [today]);
  const [viewYear, setViewYear] = useState(todayParts.year);
  const [viewMonth, setViewMonth] = useState(todayParts.month);
  const [selectedDate, setSelectedDate] = useState<string>(today);

  const monthBounds = useMemo(
    () => getMonthDateBounds(viewYear, viewMonth),
    [viewYear, viewMonth],
  );
  const weeks = useMemo(
    () => getWeeksOfMonth(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const currentMonthBounds = useMemo(
    () => getMonthDateBounds(todayParts.year, todayParts.month),
    [todayParts.year, todayParts.month],
  );
  const currentMonthWeeks = useMemo(
    () => getWeeksOfMonth(todayParts.year, todayParts.month),
    [todayParts.year, todayParts.month],
  );
  const currentWeek = useMemo(() => {
    const wn = findWeekNumberForDate(currentMonthWeeks, today);
    return (
      currentMonthWeeks.find((w) => w.weekNumber === wn) ?? currentMonthWeeks[0]
    );
  }, [currentMonthWeeks, today]);

  const monthStats = useMemo(
    () =>
      calculateStudentPeriodStats(
        student,
        currentMonthBounds.startDate,
        currentMonthBounds.endDate,
        today,
        attendanceMap,
        holidays,
      ),
    [student, currentMonthBounds, today, attendanceMap, holidays],
  );

  const weekStats = useMemo(
    () =>
      calculateStudentPeriodStats(
        student,
        currentWeek.startDate,
        currentWeek.endDate,
        today,
        attendanceMap,
        holidays,
      ),
    [student, currentWeek, today, attendanceMap, holidays],
  );

  const allTimeStats = useMemo(
    () =>
      calculateStudentPeriodStats(
        student,
        student.joinDate,
        today,
        today,
        attendanceMap,
        holidays,
      ),
    [student, today, attendanceMap, holidays],
  );

  const streaks = useMemo(
    () => calculateStudentStreaks(student, attendanceMap, today, holidays),
    [student, attendanceMap, today, holidays],
  );

  const getDayStatus = (dateStr: string): DayCellStatus => {
    if (dateStr > today) return "FUTURE";
    if (dateStr < student.joinDate) return "BEFORE_JOIN";
    if (isOffDay(dateStr, student.areaId, holidays)) return "OFF";
    const isRead =
      attendanceMap[buildAttendanceKey(student.id, dateStr)]?.isRead === true;
    return isRead ? "READ" : "UNREAD";
  };

  const todayStatus = getDayStatus(today);
  const todayHoliday = getHolidayForDate(today, student.areaId, holidays);

  const selectedDayStatus = getDayStatus(selectedDate);
  const selectedDayHoliday = getHolidayForDate(
    selectedDate,
    student.areaId,
    holidays,
  );

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const viewMonthStats = useMemo(
    () =>
      calculateStudentPeriodStats(
        student,
        monthBounds.startDate,
        monthBounds.endDate,
        today,
        attendanceMap,
        holidays,
      ),
    [student, monthBounds, today, attendanceMap, holidays],
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-10">
      {/* Header sinh viên */}
      <Card>
        <CardContent className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-ink-primary sm:text-xl">
                {student.fullName}
              </h1>
              <span className="rounded bg-ocean-tint px-2 py-0.5 text-xs font-bold tabular-nums text-ocean-dark">
                {student.birthYear}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary">
              <GraduationCap className="h-4 w-4 shrink-0 text-ocean" />
              <span className="truncate">{student.school}</span>
            </p>
            {areaName && (
              <p className="mt-0.5 text-xs text-ink-muted">{areaName}</p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onSwitchPhone}
            className="shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>Đổi SĐT</span>
          </Button>
        </CardContent>
      </Card>

      {/* Banner trạng thái hôm nay */}
      <div
        className={cn(
          "rounded-xl border p-4",
          todayStatus === "READ" && "border-green-200 bg-status-successSoft ",
          todayStatus === "OFF" &&
            "border-amber-200 bg-status-warningSoft text-status-warning",
          todayStatus === "UNREAD" &&
            "border-sky-200 bg-ocean-tint text-ocean-dark",
          (todayStatus === "BEFORE_JOIN" || todayStatus === "FUTURE") &&
            "border-surface-border bg-white text-ink-secondary",
        )}
      >
        <div className="flex items-center gap-3">
          {todayStatus === "READ" && (
            <CheckCircle2 className="h-7 w-7 shrink-0" />
          )}
          {todayStatus === "OFF" && <Sparkles className="h-7 w-7 shrink-0" />}
          {todayStatus === "UNREAD" && <Clock className="h-7 w-7 shrink-0" />}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80 tabular-nums">
              Hôm nay · {formatDateVN(today)}
            </p>
            <p className="text-base font-bold">
              {todayStatus === "READ" && "Bạn đã hoàn thành đọc NCSS hôm nay!"}
              {todayStatus === "OFF" &&
                (isSunday(today)
                  ? "Hôm nay là Chủ Nhật — ngày nghỉ cố định (không đứt chuỗi)."
                  : `Ngày nghỉ lễ: ${todayHoliday?.title ?? "Nghỉ lễ"} (không đứt chuỗi).`)}
              {todayStatus === "UNREAD" &&
                "Hôm nay chưa ghi nhận điểm danh đọc Kinh Thánh."}
              {todayStatus === "BEFORE_JOIN" &&
                `Bạn bắt đầu tham gia từ ngày ${formatDateVN(student.joinDate)}.`}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Thẻ KPI Cá Nhân */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">
                Tháng {todayParts.month}
              </span>
              <CalendarDays className="h-4 w-4 text-ocean" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {monthStats.rate !== null
                ? `${monthStats.rate.toFixed(1)}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
              {monthStats.readDaysCount} / {monthStats.validDaysCount} ngày hợp
              lệ
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">
                Chuỗi liên tiếp
              </span>
              <Flame className="h-4 w-4 text-status-warning" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {streaks.currentStreak} ngày
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-ink-muted">
              <Trophy className="h-3.5 w-3.5 text-status-warning" />
              Kỷ lục: {streaks.bestStreak} ngày
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">
                {currentWeek.label}
              </span>
              <BookOpenCheck className="h-4 w-4 text-ocean" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {weekStats.readDaysCount} / {weekStats.validDaysCount}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
              {weekStats.rate !== null
                ? `Đạt ${weekStats.rate.toFixed(1)}%`
                : "Chưa có ngày tính"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">
                Tổng tích lũy
              </span>
              <CheckCircle2 className="h-4 w-4 text-status-success" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {allTimeStats.readDaysCount} ngày
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
              Từ {formatShortDateVN(student.joinDate)} ·{" "}
              {allTimeStats.rate !== null
                ? `${allTimeStats.rate.toFixed(1)}%`
                : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Lịch Tháng 7 Cột Trực Quan */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="tabular-nums">
                Lịch Tháng {viewMonth}/{viewYear}
              </CardTitle>
              <p className="text-xs tabular-nums text-ink-secondary">
                {viewMonthStats.readDaysCount}/{viewMonthStats.validDaysCount}{" "}
                ngày
                {viewMonthStats.rate !== null
                  ? ` (${viewMonthStats.rate.toFixed(1)}%)`
                  : ""}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={goPrevMonth}
                aria-label="Tháng trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={goNextMonth}
                aria-label="Tháng sau"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_SHORT_LABELS.map((lbl, idx) => (
              <div
                key={lbl}
                className={cn(
                  "py-1 text-xs font-bold",
                  idx === 6 ? "text-status-warning" : "text-ink-muted",
                )}
              >
                {lbl}
              </div>
            ))}

            {weeks.flatMap((week) =>
              week.calendarSlots.map((dateStr, slotIdx) => {
                if (!dateStr) {
                  return (
                    <div
                      key={`empty-${week.weekNumber}-${slotIdx}`}
                      className="min-h-[44px]"
                    />
                  );
                }
                const status = getDayStatus(dateStr);
                const dayNum = Number(dateStr.slice(8, 10));
                const isSelected = selectedDate === dateStr;
                const isToday = dateStr === today;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={cn(
                      "flex min-h-[44px] flex-col items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-colors",
                      status === "READ" &&
                        "border-green-200 bg-status-successSoft text-status-success",
                      status === "UNREAD" &&
                        "border-red-200 bg-status-dangerSoft text-status-danger",
                      status === "OFF" &&
                        "border-amber-200 bg-status-warningSoft text-status-warning",
                      (status === "FUTURE" || status === "BEFORE_JOIN") &&
                        "border-surface-border bg-surface-canvas text-ink-muted",
                      isSelected && "ring-2 ring-ocean ring-offset-1",
                      isToday && "font-bold underline",
                    )}
                  >
                    <span>{dayNum}</span>
                  </button>
                );
              }),
            )}
          </div>

          {/* Chi tiết ngày đang chạm */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-border bg-surface-canvas p-3 text-sm">
            <span className="font-semibold tabular-nums text-ink-primary">
              Ngày {formatDateVN(selectedDate)}
            </span>
            <div className="flex items-center gap-2">
              {selectedDayStatus === "READ" && (
                <Badge variant="success">Đã đọc</Badge>
              )}
              {selectedDayStatus === "UNREAD" && (
                <Badge variant="danger">Chưa đọc</Badge>
              )}
              {selectedDayStatus === "OFF" && (
                <Badge variant="warning">
                  {isSunday(selectedDate)
                    ? "Chủ Nhật (Nghỉ)"
                    : `Nghỉ lễ: ${selectedDayHoliday?.title ?? ""}`}
                </Badge>
              )}
              {selectedDayStatus === "FUTURE" && (
                <Badge variant="neutral">Ngày tương lai</Badge>
              )}
              {selectedDayStatus === "BEFORE_JOIN" && (
                <Badge variant="neutral">Trước ngày tham gia</Badge>
              )}
            </div>
          </div>

          {/* Chú thích màu */}
          <div className="flex flex-wrap gap-3 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-status-successSoft border border-green-300" />
              Đã đọc
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-status-dangerSoft border border-red-300" />
              Chưa đọc
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-status-warningSoft border border-amber-300" />
              Ngày nghỉ (CN / Lễ)
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Chi Tiết Từng Tuần Trong Tháng (T2 – T7) */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Chi Tiết Từng Tuần (T2 – T7)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {weeks.map((week) => {
            const wStats = calculateStudentPeriodStats(
              student,
              week.startDate,
              week.endDate,
              today,
              attendanceMap,
              holidays,
            );
            return (
              <div
                key={week.weekNumber}
                className="rounded-xl border border-surface-border bg-white p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold text-ink-primary">
                      {week.label}
                    </span>
                    <span className="ml-2 text-xs tabular-nums text-ink-muted">
                      {week.dateRangeLabel}
                    </span>
                  </div>
                  <Badge
                    variant={
                      wStats.rate === null
                        ? "neutral"
                        : wStats.rate >= 80
                          ? "success"
                          : wStats.rate >= 50
                            ? "ocean"
                            : "danger"
                    }
                  >
                    {wStats.readDaysCount}/{wStats.validDaysCount} ngày
                  </Badge>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {week.calendarSlots.slice(0, 6).map((dateStr, idx) => {
                    const label = ACTIVE_WEEKDAY_LABELS[idx];
                    if (!dateStr) {
                      return (
                        <div
                          key={`${week.weekNumber}-${label}`}
                          className="flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-surface-canvas text-xs text-ink-muted opacity-40"
                        >
                          <span>{label}</span>
                        </div>
                      );
                    }
                    const status = getDayStatus(dateStr);
                    return (
                      <div
                        key={dateStr}
                        className={cn(
                          "flex min-h-[44px] flex-col items-center justify-center rounded-lg border text-xs font-semibold tabular-nums",
                          status === "READ" &&
                            "border-green-200 bg-status-successSoft text-status-success",
                          status === "UNREAD" &&
                            "border-red-200 bg-status-dangerSoft text-status-danger",
                          status === "OFF" &&
                            "border-amber-200 bg-status-warningSoft text-status-warning",
                          (status === "FUTURE" || status === "BEFORE_JOIN") &&
                            "border-surface-border bg-surface-canvas text-ink-muted",
                        )}
                      >
                        <span>{label}</span>
                        <span className="mt-0.5 text-[10px]">
                          {status === "READ" && (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {status === "UNREAD" && (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {status === "OFF" && "Nghỉ"}
                          {(status === "FUTURE" || status === "BEFORE_JOIN") &&
                            "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
