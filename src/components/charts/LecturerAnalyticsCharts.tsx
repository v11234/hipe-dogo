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
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export function LecturerAnalyticsCharts({
  enrollmentByCourse,
  passFailStats,
}: {
  enrollmentByCourse: { code: string; enrolled: number }[];
  passFailStats: { name: string; value: number }[];
}) {
  const PF_COLORS = ["#059669", "#dc2626", "#d97706"];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Enrollment per Assigned Course</CardTitle>
          <CardDescription>Registered students in each of your courses</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {enrollmentByCourse.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No assigned courses yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enrollmentByCourse}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="code" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar
                  dataKey="enrolled"
                  name="Enrolled Students"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Course Assessment Outcomes</CardTitle>
          <CardDescription>Pass vs. Fail vs. Pending across your courses</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {passFailStats.every((s) => s.value === 0) ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No graded results recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={passFailStats}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={82}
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
