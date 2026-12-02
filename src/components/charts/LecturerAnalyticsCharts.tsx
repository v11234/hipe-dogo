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
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function LecturerAnalyticsCharts({
  enrollmentByCourse,
  passFailStats,
}: {
  enrollmentByCourse: { code: string; enrolled: number }[];
  passFailStats: { name: string; value: number }[];
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const PF_COLORS = ["#13462B", "#DC2626", "#F4A71D"];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Enrollment per Assigned Course</CardTitle>
          <CardDescription>Registered students in each of your courses</CardDescription>
        </CardHeader>
        <CardContent>
          {!mounted ? (
            <Skeleton className="h-[240px] w-full rounded-lg" />
          ) : enrollmentByCourse.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              No assigned courses yet.
            </div>
          ) : (
            <div className="h-[240px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={enrollmentByCourse}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="code" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar
                    dataKey="enrolled"
                    name="Enrolled Students"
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

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Course Assessment Outcomes</CardTitle>
          <CardDescription>Pass vs. Fail vs. Pending across your courses</CardDescription>
        </CardHeader>
        <CardContent>
          {!mounted ? (
            <Skeleton className="h-[240px] w-full rounded-lg" />
          ) : passFailStats.every((s) => s.value === 0) ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              No graded results recorded yet.
            </div>
          ) : (
            <div className="h-[240px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={passFailStats}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={4}
                    label
                    isAnimationActive={false}
                  >
                    {passFailStats.map((_, idx) => (
                      <Cell key={idx} fill={PF_COLORS[idx % PF_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
