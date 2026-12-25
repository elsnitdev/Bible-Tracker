"use client";

/**
 * Biểu đồ cột phẳng Ocean Blue (#0284C7) sử dụng Recharts:
 * - Tự động hiển thị theo Tuần nếu xem 1 tháng, và theo Tháng nếu xem nhiều tháng.
 */

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface ChartBucketPoint {
  label: string;
  rate: number;
  readDays: number;
  validDays: number;
}

export interface AnalyticsChartCardProps {
  title: string;
  subtitle: string;
  data: ChartBucketPoint[];
}

export function AnalyticsChartCard({
  title,
  subtitle,
  data,
}: AnalyticsChartCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>{title}</CardTitle>
        <p className="text-xs text-ink-secondary">{subtitle}</p>
      </CardHeader>
      <CardContent>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E2E8F0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={{ stroke: "#CBD5E1" }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#F0F9FF" }}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#CBD5E1",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
                formatter={(value: number) => [
                  `${value.toFixed(1)}%`,
                  "Tỉ lệ đọc",
                ]}
              />
              <Bar
                dataKey="rate"
                fill="#0058e1"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
