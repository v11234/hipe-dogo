"use client";

import * as React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = ["#13462B", "#F4A71D", "#1E6B43", "#111815", "#D97706", "#059669"];
const GRADE_COLORS: Record<string, string> = {
  A: "#13462B",
  "B+": "#1E6B43",
  B: "#2E8B57",
  "C+": "#F4A71D",
  C: "#D97706",
  F: "#DC2626",
};

export interface AdminChartsProps {
  studentsByFaculty: { name: string; count: number }[];
  paymentsByMethod: { name: string; amount: number }[];
  monthlyRevenue: { month: string; amount: number }[];
  gradeDistribution: { grade: string; count: number }[];
  studentsByLevel?: { level: string; count: number }[];
}

export function AdminAnalyticsCharts({
  studentsByFaculty,
  paymentsByMethod,
  monthlyRevenue,
  gradeDistribution,
  studentsByLevel,
}: AdminChartsProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const ChartPlaceholder = <Skeleton className="h-[260px] w-full rounded-lg" />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Trend */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Monthly Revenue Trend (XAF)</CardTitle>
            <CardDescription>
              Verified Mobile Money tuition collections over recent months
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mounted ? (
              ChartPlaceholder
            ) : monthlyRevenue.every((m) => m.amount === 0) ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                No verified payments in this period yet.
              </div>
            ) : (
              <div className="h-[260px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={monthlyRevenue}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#13462B" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#13462B" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis
                      fontSize={12}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                    />
                    <Tooltip
                      formatter={(v: number) => `${v.toLocaleString()} XAF`}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      name="Revenue"
                      stroke="#13462B"
                      strokeWidth={2.5}
                      fill="url(#revGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Grade Distribution Curve */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Academic Grade Distribution</CardTitle>
            <CardDescription>
              Published course results across the 100-point / 4.0 GPA scale
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mounted ? (
              ChartPlaceholder
            ) : gradeDistribution.every((g) => g.count === 0) ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                No published examination results yet.
              </div>
            ) : (
              <div className="h-[260px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={gradeDistribution}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="grade" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Students"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    >
                      {gradeDistribution.map((entry) => (
                        <Cell
                          key={entry.grade}
                          fill={GRADE_COLORS[entry.grade] ?? "#13462B"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Students by Faculty */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Students by Faculty</CardTitle>
            <CardDescription>
              Active enrollment distribution across faculties
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mounted ? (
              ChartPlaceholder
            ) : studentsByFaculty.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                No enrollment data yet.
              </div>
            ) : (
              <div className="h-[260px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={studentsByFaculty}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Students"
                      fill="#13462B"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Revenue by Mobile Money Channel */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Verified Revenue by Payment Channel</CardTitle>
            <CardDescription>
              MTN Mobile Money vs. Orange Money collections (XAF)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mounted ? (
              ChartPlaceholder
            ) : paymentsByMethod.every((p) => p.amount === 0) ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                No verified payments recorded yet.
              </div>
            ) : (
              <div className="h-[260px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={paymentsByMethod}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={4}
                      label
                      isAnimationActive={false}
                    >
                      {paymentsByMethod.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => `${v.toLocaleString()} XAF`}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {studentsByLevel && studentsByLevel.length > 0 && (
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Enrollment by Academic Level</CardTitle>
            <CardDescription>
              Student cohort distribution from Level 100 through Level 500+
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mounted ? (
              ChartPlaceholder
            ) : (
              <div className="h-[240px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={studentsByLevel}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="level" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Students"
                      fill="#F4A71D"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
