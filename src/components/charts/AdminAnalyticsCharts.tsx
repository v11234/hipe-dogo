"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  SvgAreaChart,
  SvgBarChart,
  SvgDonutChart,
} from "@/components/charts/SvgCharts";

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
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Monthly Revenue Trend (XAF)</CardTitle>
            <CardDescription>
              Verified Mobile Money tuition collections over recent months
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SvgAreaChart
              data={monthlyRevenue.map((m) => ({
                label: m.month,
                value: m.amount,
              }))}
              color="#13462B"
              valueFormatter={(v) =>
                v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
              }
            />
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
            <SvgBarChart
              data={gradeDistribution.map((g) => ({
                label: g.grade,
                value: g.count,
                color: GRADE_COLORS[g.grade] ?? "#13462B",
              }))}
            />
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
            {studentsByFaculty.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                No enrollment data yet.
              </div>
            ) : (
              <SvgBarChart
                data={studentsByFaculty.map((f) => ({
                  label: f.name,
                  value: f.count,
                  color: "#13462B",
                }))}
              />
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
          <CardContent className="pt-2">
            <SvgDonutChart
              data={paymentsByMethod.map((p, i) => ({
                label: p.name,
                value: p.amount,
                color: i === 0 ? "#F4A71D" : "#13462B",
              }))}
              centerLabel="Verified"
              valueFormatter={(v) => `${v.toLocaleString()} XAF`}
            />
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
            <SvgBarChart
              data={studentsByLevel.map((l) => ({
                label: l.level,
                value: l.count,
                color: "#F4A71D",
              }))}
              height={220}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
