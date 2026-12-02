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
  SvgStackedBarChart,
} from "@/components/charts/SvgCharts";

export function StudentAnalyticsCharts({
  gpaTrend,
  courseScores,
}: {
  gpaTrend: { semester: string; gpa: number; cgpa: number }[];
  courseScores: { code: string; ca: number; exam: number }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Cumulative GPA Trend</CardTitle>
          <CardDescription>
            Academic trajectory across semesters (4.00 scale)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {gpaTrend.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              Published semester GPA history will appear here.
            </div>
          ) : (
            <SvgAreaChart
              data={gpaTrend.map((g) => ({
                label: g.semester,
                value: g.cgpa,
              }))}
              color="#13462B"
              valueFormatter={(v) => v.toFixed(2)}
            />
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Course Scores Breakdown (/100)</CardTitle>
          <CardDescription>
            Continuous Assessment (CA /30) + Final Examination (/70)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {courseScores.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              No published course scores yet.
            </div>
          ) : (
            <SvgStackedBarChart
              data={courseScores.map((c) => ({
                label: c.code,
                partA: c.ca,
                partB: c.exam,
              }))}
              maxValue={100}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
