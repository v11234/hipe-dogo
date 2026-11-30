"use client";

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
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Revenue Trend (XAF)</CardTitle>
            <CardDescription>
              Verified Mobile Money tuition collections over recent months
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {monthlyRevenue.every((m) => m.amount === 0) ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No verified payments in this period yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenue}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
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
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#revGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Grade Distribution Curve */}
        <Card>
          <CardHeader>
            <CardTitle>Academic Grade Distribution</CardTitle>
            <CardDescription>
              Published course results across the 100-point / 4.0 GPA scale
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {gradeDistribution.every((g) => g.count === 0) ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No published examination results yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeDistribution}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="grade" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" name="Students" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                    {gradeDistribution.map((entry) => (
                      <Cell
                        key={entry.grade}
                        fill={GRADE_COLORS[entry.grade] ?? "#2563eb"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Students by Faculty */}
        <Card>
          <CardHeader>
            <CardTitle>Students by Faculty</CardTitle>
            <CardDescription>
              Active enrollment distribution across faculties
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {studentsByFaculty.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No enrollment data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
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
            )}
          </CardContent>
        </Card>

        {/* Revenue by Mobile Money Channel */}
        <Card>
          <CardHeader>
            <CardTitle>Verified Revenue by Payment Channel</CardTitle>
            <CardDescription>
              MTN Mobile Money vs. Orange Money collections (XAF)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {paymentsByMethod.every((p) => p.amount === 0) ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No verified payments recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentsByMethod}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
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
            )}
          </CardContent>
        </Card>
      </div>

      {studentsByLevel && studentsByLevel.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Enrollment by Academic Level</CardTitle>
            <CardDescription>
              Student cohort distribution from Level 100 through Level 500+
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}
