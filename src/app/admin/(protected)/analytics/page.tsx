"use client";

/**
 * Trang Thống Kê & Báo Cáo (/admin/analytics):
 * - Bộ chọn Period (Từ tháng – Đến tháng + Năm + 4 preset nhanh)
 * - 3 Thanh Loading Ngang >=50%, >=70%, >=80% kèm Selection đồng bộ lọc bảng
 * - 4 thẻ KPI, Biểu đồ cột phẳng (theo Tuần hoặc theo Tháng)
 * - So sánh Khu vực (Super Admin), Cảnh báo vắng >= 3 ngày
 * - Bảng chi tiết sinh viên (Tên – Năm sinh – Trường, Sort, Filter, Phân trang) + Xuất Excel/CSV UTF-8 BOM.
 */

import { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Download,
  Flame,
  Search,
  Users,
} from "lucide-react";
import { ABSENT_ALERT_DAYS, ANALYTICS_SORT_OPTIONS } from "@/config/constants";
import {
  AbsentAlertCard,
  type AbsentAlertItem,
} from "@/components/analytics/AbsentAlertCard";
import {
  AnalyticsChartCard,
  type ChartBucketPoint,
} from "@/components/analytics/AnalyticsChartCard";
import {
  AreaComparisonCard,
  type AreaComparisonItem,
} from "@/components/analytics/AreaComparisonCard";
import {
  EmptyStateCard,
  PaginationBar,
  PeriodSelectorCard,
  RateBadge,
  SortSelect,
  StreakBadge,
  StudentIdentityBlock,
  ThresholdLoadingBars,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/context/AppContext";
import { usePagination, usePeriodRange, useStudentFilterSort } from "@/hooks";
import { getMonthDateBounds, getWeeksOfMonth } from "@/lib/date";
import {
  calculateConsecutiveMissedDays,
  calculatePeriodThresholds,
  calculateStudentPeriodStats,
  calculateStudentStreaks,
} from "@/lib/domain";
import { buildCsvContent } from "@/lib/export/csvExporter";
import type { ThresholdSelection } from "@/types/domain";

export default function AnalyticsPage() {
  const {
    db,
    scopedStudents,
    attendanceMap,
    today,
    session,
    effectiveAreaId,
    showToast,
  } = useApp();

  const {
    range,
    bounds,
    periodLabel,
    isSingleMonth,
    currentYear,
    setYear,
    setFromMonth,
    setToMonth,
    applyPreset,
  } = usePeriodRange(today);

  const [selectedThreshold, setSelectedThreshold] =
    useState<ThresholdSelection>("ALL");

  const areaNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of db.areas) map[a.id] = a.name;
    return map;
  }, [db.areas]);

  const studentRows = useMemo(() => {
    return scopedStudents.map((student) => {
      const periodStats = calculateStudentPeriodStats(
        student,
        bounds.startDate,
        bounds.endDate,
        today,
        attendanceMap,
        db.holidays,
      );
      const streaks = calculateStudentStreaks(
        student,
        attendanceMap,
        today,
        db.holidays,
      );
      const missedRecent = calculateConsecutiveMissedDays(
        student,
        attendanceMap,
        today,
        db.holidays,
      );
      return {
        student,
        periodStats,
        streak: streaks.currentStreak,
        bestStreak: streaks.bestStreak,
        rate: periodStats.rate,
        missedRecent,
      };
    });
  }, [scopedStudents, bounds, today, attendanceMap, db.holidays]);

  const thresholdStats = useMemo(
    () => calculatePeriodThresholds(studentRows.map((r) => r.periodStats)),
    [studentRows],
  );

  // 4 KPI tổng quan
  const kpiSummary = useMemo(() => {
    let totalRead = 0;
    let totalValid = 0;
    let bestCurrentStreak = 0;
    for (const r of studentRows) {
      totalRead += r.periodStats.readDaysCount;
      totalValid += r.periodStats.validDaysCount;
      if (r.streak > bestCurrentStreak) bestCurrentStreak = r.streak;
    }
    const overallRate =
      totalValid > 0 ? Math.round((totalRead / totalValid) * 1000) / 10 : null;
    return {
      totalStudents: studentRows.length,
      overallRate,
      totalRead,
      totalValid,
      bestCurrentStreak,
      above80Count: thresholdStats.buckets[80].count,
    };
  }, [studentRows, thresholdStats]);

  // Dữ liệu biểu đồ cột phẳng: theo Tuần nếu xem 1 tháng, theo Tháng nếu xem nhiều tháng
  const chartData: ChartBucketPoint[] = useMemo(() => {
    if (isSingleMonth) {
      const weeks = getWeeksOfMonth(range.year, range.fromMonth);
      return weeks.map((w) => {
        let readDays = 0;
        let validDays = 0;
        for (const s of scopedStudents) {
          const st = calculateStudentPeriodStats(
            s,
            w.startDate,
            w.endDate,
            today,
            attendanceMap,
            db.holidays,
          );
          readDays += st.readDaysCount;
          validDays += st.validDaysCount;
        }
        const rate =
          validDays > 0 ? Math.round((readDays / validDays) * 1000) / 10 : 0;
        return { label: w.label, rate, readDays, validDays };
      });
    }

    const points: ChartBucketPoint[] = [];
    for (let m = range.fromMonth; m <= range.toMonth; m += 1) {
      const mb = getMonthDateBounds(range.year, m);
      let readDays = 0;
      let validDays = 0;
      for (const s of scopedStudents) {
        const st = calculateStudentPeriodStats(
          s,
          mb.startDate,
          mb.endDate,
          today,
          attendanceMap,
          db.holidays,
        );
        readDays += st.readDaysCount;
        validDays += st.validDaysCount;
      }
      const rate =
        validDays > 0 ? Math.round((readDays / validDays) * 1000) / 10 : 0;
      points.push({ label: `T${m}`, rate, readDays, validDays });
    }
    return points;
  }, [isSingleMonth, range, scopedStudents, today, attendanceMap, db.holidays]);

  // So sánh khu vực (Super Admin)
  const areaComparison: AreaComparisonItem[] = useMemo(() => {
    if (session?.role !== "SUPER_ADMIN") return [];
    return db.areas.map((area) => {
      const areaStudents = db.students.filter((s) => s.areaId === area.id);
      let readDays = 0;
      let validDays = 0;
      let above80Count = 0;
      for (const s of areaStudents) {
        const st = calculateStudentPeriodStats(
          s,
          bounds.startDate,
          bounds.endDate,
          today,
          attendanceMap,
          db.holidays,
        );
        readDays += st.readDaysCount;
        validDays += st.validDaysCount;
        if (st.rate !== null && st.rate >= 80) above80Count += 1;
      }
      const rate =
        validDays > 0 ? Math.round((readDays / validDays) * 1000) / 10 : null;
      return {
        areaId: area.id,
        areaName: area.name,
        studentCount: areaStudents.length,
        rate,
        above80Count,
      };
    });
  }, [
    session,
    db.areas,
    db.students,
    bounds,
    today,
    attendanceMap,
    db.holidays,
  ]);

  // Cảnh báo vắng >= 3 ngày liên tiếp
  const absentAlerts: AbsentAlertItem[] = useMemo(() => {
    return studentRows
      .filter((r) => r.missedRecent >= ABSENT_ALERT_DAYS)
      .sort((a, b) => b.missedRecent - a.missedRecent)
      .map((r) => ({ student: r.student, missedDays: r.missedRecent }));
  }, [studentRows]);

  // Lọc bảng chi tiết đồng bộ với thanh ngưỡng
  const thresholdFilteredRows = useMemo(() => {
    if (selectedThreshold === "ALL") return studentRows;
    return studentRows.filter(
      (r) => r.rate !== null && r.rate >= selectedThreshold,
    );
  }, [studentRows, selectedThreshold]);

  const {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    items: sortedRows,
  } = useStudentFilterSort(thresholdFilteredRows, "rate_desc");

  const pagination = usePagination(sortedRows, [
    bounds.startDate,
    bounds.endDate,
    selectedThreshold,
    searchQuery,
    sortKey,
    effectiveAreaId,
  ]);

  const handleExportCsv = () => {
    const headers = [
      "STT",
      "Họ và tên",
      "Năm sinh",
      "Trường đang theo học",
      "Khu vực",
      "Trạng thái",
      "Số ngày đã đọc",
      "Tổng ngày hợp lệ",
      "Tỉ lệ (%)",
      "Streak hiện tại",
      "Kỷ lục Streak",
    ];
    const csvRows = sortedRows.map((row, idx) => [
      idx + 1,
      row.student.fullName,
      row.student.birthYear,
      row.student.school,
      areaNameMap[row.student.areaId] ?? "",
      row.student.isActive ? "Đang sinh hoạt" : "Tạm nghỉ",
      row.periodStats.readDaysCount,
      row.periodStats.validDaysCount,
      row.rate !== null ? `${row.rate.toFixed(1)}%` : "—",
      row.streak,
      row.bestStreak,
    ]);

    const content = buildCsvContent(headers, csvRows);
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `thong-ke-doc-kinh-thanh-${range.year}-T${range.fromMonth}-T${range.toMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Đã xuất file báo cáo Excel/CSV (UTF-8).");
  };

  const showAreaName =
    session?.role === "SUPER_ADMIN" && effectiveAreaId === null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">
            Thống Kê & Báo Cáo
          </h1>
          <p className="text-xs text-ink-secondary">
            Kỳ báo cáo:{" "}
            <strong className="text-ink-primary">{periodLabel}</strong>
          </p>
        </div>

        <Button type="button" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          <span>Xuất Excel / CSV</span>
        </Button>
      </div>

      {/* 1. Bộ chọn Period */}
      <PeriodSelectorCard
        range={range}
        currentYear={currentYear}
        onYearChange={setYear}
        onFromMonthChange={setFromMonth}
        onToMonthChange={setToMonth}
        onApplyPreset={applyPreset}
      />

      {/* 2. 3 Thanh Loading Ngang (>=50%, >=70%, >=80%) */}
      <ThresholdLoadingBars
        stats={thresholdStats}
        selected={selectedThreshold}
        onSelectThreshold={setSelectedThreshold}
      />

      {/* 3. 4 Thẻ KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
              <span>Tỉ lệ trung bình</span>
              <CheckCircle2 className="h-4 w-4 text-ocean" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {kpiSummary.overallRate !== null
                ? `${kpiSummary.overallRate.toFixed(1)}%`
                : "—"}
            </p>
            <p className="text-xs tabular-nums text-ink-muted">
              {kpiSummary.totalRead}/{kpiSummary.totalValid} lượt đọc
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
              <span>Tổng sinh viên</span>
              <Users className="h-4 w-4 text-ocean" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {kpiSummary.totalStudents}
            </p>
            <p className="text-xs tabular-nums text-ink-muted">
              {thresholdStats.eligibleTotal} SV có ngày hợp lệ
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
              <span>Đạt ≥ 80%</span>
              <Award className="h-4 w-4 text-status-success" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-status-success">
              {kpiSummary.above80Count} SV
            </p>
            <p className="text-xs tabular-nums text-ink-muted">
              {thresholdStats.buckets[80].percentage.toFixed(1)}% tổng số
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
              <span>Streak cao nhất</span>
              <Flame className="h-4 w-4 text-status-warning" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink-primary">
              {kpiSummary.bestCurrentStreak} ngày
            </p>
            <p className="text-xs text-ink-muted">Chuỗi đang duy trì</p>
          </CardContent>
        </Card>
      </div>

      {/* 4. Biểu đồ cột phẳng */}
      <AnalyticsChartCard
        title={
          isSingleMonth
            ? `Biểu Đồ Tỉ Lệ Theo Tuần — ${periodLabel}`
            : `Biểu Đồ Tỉ Lệ Theo Tháng — ${periodLabel}`
        }
        subtitle="Tỉ lệ hoàn thành đọc Kinh Thánh (%) trên tổng ngày hợp lệ"
        data={chartData}
      />

      {/* 5. So sánh khu vực (Super Admin) & 6. Cảnh báo vắng >= 3 ngày */}
      <div className="grid grid-cols-1 gap-4">
        {session?.role === "SUPER_ADMIN" && (
          <AreaComparisonCard items={areaComparison} />
        )}
        <AbsentAlertCard
          items={absentAlerts}
          areaNameMap={areaNameMap}
          showAreaName={showAreaName}
        />
      </div>

      {/* 7. Bảng chi tiết sinh viên */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>
              Chi Tiết Sinh Viên ({sortedRows.length})
              {selectedThreshold !== "ALL" && (
                <span className="ml-2 text-xs font-semibold text-ocean">
                  · Đang lọc ≥ {selectedThreshold}%
                </span>
              )}
            </CardTitle>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                placeholder="Tìm tên, năm sinh, trường..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <SortSelect
              value={sortKey}
              onChange={setSortKey}
              options={ANALYTICS_SORT_OPTIONS}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {pagination.paginatedItems.length === 0 ? (
            <EmptyStateCard
              title="Không có sinh viên phù hợp bộ lọc"
              description="Thử chuyển chọn 'Tất cả (3 mức)' ở khối ngưỡng đọc hoặc đổi từ khóa."
            />
          ) : (
            <div className="divide-y divide-surface-border rounded-xl border border-surface-border">
              {pagination.paginatedItems.map((row) => (
                <div
                  key={row.student.id}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <StudentIdentityBlock
                    student={row.student}
                    areaName={
                      showAreaName ? areaNameMap[row.student.areaId] : undefined
                    }
                    className="flex-1"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <span className="text-xs font-semibold tabular-nums text-ink-secondary">
                      {row.periodStats.readDaysCount}/
                      {row.periodStats.validDaysCount} ngày
                    </span>
                    <StreakBadge streak={row.streak} />
                    <RateBadge rate={row.rate} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <PaginationBar
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalItems={pagination.totalItems}
            totalPages={pagination.totalPages}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </CardContent>
      </Card>
    </div>
  );
}
