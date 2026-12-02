"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { SvgBarChart, SvgDonutChart } from "@/components/charts/SvgCharts";

export function LecturerAnalyticsCharts({
  enrollmentByCourse,
  passFailStats,
}: {
  enrollmentByCourse: { code: string; enrolled: number }[];
  passFailStats: { name: string; value: number }[];
}) {
  const PF_COLORS = ["#13462B", "#DC2626", "#F4A71D"];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Enrollment per Assigned Course</CardTitle>
          <CardDescription>
            Registered students in each of your courses
          </CardDescription>
        </CardHeader>
        <CardContent>
          {enrollmentByCourse.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              No assigned courses yet.
            </div>
          ) : (
            <SvgBarChart
              data={enrollmentByCourse.map((c) => ({
                label: c.code,
                value: c.enrolled,
                color: "#13462B",
              }))}
            />
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Course Assessment Outcomes</CardTitle>
          <CardDescription>
            Pass vs. Fail vs. Ungraded across your courses
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <SvgDonutChart
            data={passFailStats.map((s, idx) => ({
              label: s.name,
              value: s.value,
              color: PF_COLORS[idx % PF_COLORS.length],
            }))}
            centerLabel="Results"
          />
        </CardContent>
      </Card>
    </div>
  );
}
