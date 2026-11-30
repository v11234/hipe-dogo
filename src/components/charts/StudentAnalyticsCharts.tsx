"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export function StudentAnalyticsCharts({
  gpaTrend,
  courseScores,
}: {
  gpaTrend: { semester: string; gpa: number; cgpa: number }[];
  courseScores: { code: string; ca: number; exam: number }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>GPA &amp; CGPA Trend</CardTitle>
          <CardDescription>Academic trajectory across semesters (4.00 scale)</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {gpaTrend.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Published semester GPA history will appear here.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={gpaTrend}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="semester" fontSize={12} />
                <YAxis domain={[0, 4]} fontSize={12} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="gpa"
                  name="Semester GPA"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cgpa"
                  name="Cumulative CGPA"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Course Scores Breakdown (/100)</CardTitle>
          <CardDescription>Continuous Assessment (CA /30) + Final Examination (/70)</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {courseScores.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No published course scores yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseScores}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="code" fontSize={12} />
                <YAxis domain={[0, 100]} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="ca" name="CA" stackId="a" fill="#6366f1" isAnimationActive={false} />
                <Bar
                  dataKey="exam"
                  name="Exam"
                  stackId="a"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
