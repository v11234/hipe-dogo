import Link from "next/link";
import {
  BookOpen,
  Users,
  FileText,
  FileSpreadsheet,
  CalendarClock,
  Megaphone,
} from "lucide-react";
import { ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LecturerAnalyticsCharts } from "@/components/charts/LecturerAnalyticsCharts";
import { formatDate } from "@/lib/types";

export default async function LecturerDashboardPage() {
  const ctx = await requireRole([Role.LECTURER]);
  if (!ctx.lecturerId) {
    return (
      <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        Your lecturer profile is not linked yet. Please contact the Administrator.
      </div>
    );
  }

  const [allocations, announcements] = await Promise.all([
    prisma.courseAllocation.findMany({
      where: { lecturerId: ctx.lecturerId },
      include: {
        course: { include: { level: true, department: true } },
        semester: { include: { academicYear: true } },
        timetables: true,
        assignments: {
          include: {
            submissions: { where: { score: null } },
          },
        },
        attendanceSessions: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.announcement.findMany({
      where: { OR: [{ targetRole: null }, { targetRole: Role.LECTURER }] },
      take: 5,
      orderBy: { publishedAt: "desc" },
    }),
  ]);

  const courseSemesterPairs = allocations.map((a) => ({
    courseId: a.courseId,
    semesterId: a.semesterId,
  }));

  const [enrolledCount, draftResultsCount, courseRegistrations] =
    courseSemesterPairs.length > 0
      ? await Promise.all([
          prisma.courseRegistration.count({
            where: { OR: courseSemesterPairs },
          }),
          prisma.courseResult.count({
            where: {
              status: { in: [ResultStatus.DRAFT, ResultStatus.REJECTED] },
              registration: { OR: courseSemesterPairs },
            },
          }),
          prisma.courseRegistration.findMany({
            where: { OR: courseSemesterPairs },
            include: { course: true, result: true },
          }),
        ])
      : [0, 0, []];

  const enrollmentByCourse = allocations.map((a) => ({
    code: a.course.code,
    enrolled: courseRegistrations.filter(
      (r) => r.courseId === a.courseId && r.semesterId === a.semesterId
    ).length,
  }));

  const passCount = courseRegistrations.filter((r) => r.result?.isPassed).length;
  const failCount = courseRegistrations.filter(
    (r) => r.result && !r.result.isPassed
  ).length;
  const pendingResultCount = courseRegistrations.filter((r) => !r.result).length;
  const passFailStats = [
    { name: "Passed", value: passCount },
    { name: "Failed", value: failCount },
    { name: "Ungraded", value: pendingResultCount },
  ];

  const pendingGradingCount = allocations.reduce(
    (sum, a) =>
      sum + a.assignments.reduce((asum, asg) => asum + asg.submissions.length, 0),
    0
  );

  const upcomingLectures = allocations.flatMap((a) =>
    a.timetables.map((t) => ({
      id: t.id,
      courseCode: a.course.code,
      courseTitle: a.course.title,
      dayOfWeek: t.dayOfWeek,
      startTime: t.startTime,
      endTime: t.endTime,
      venue: t.venue,
    }))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${ctx.displayName}`}
        description="Manage your assigned courses, lectures, attendance, assignments, and examination marks."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/materials">Upload Materials</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/results/entry">Enter Course Marks</Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Courses"
          value={allocations.length}
          icon={<BookOpen className="h-5 w-5" />}
          accentClass="bg-blue-500/15 text-blue-600 dark:text-blue-400"
        />
        <StatCard
          title="Enrolled Students"
          value={enrolledCount}
          icon={<Users className="h-5 w-5" />}
          accentClass="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          title="Submissions to Grade"
          value={pendingGradingCount}
          icon={<FileText className="h-5 w-5" />}
          accentClass="bg-amber-500/15 text-amber-600 dark:text-amber-400"
        />
        <StatCard
          title="Draft / Rejected Marks"
          value={draftResultsCount}
          subtitle="Awaiting submission"
          icon={<FileSpreadsheet className="h-5 w-5" />}
          accentClass="bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
        />
      </div>

      <LecturerAnalyticsCharts
        enrollmentByCourse={enrollmentByCourse}
        passFailStats={passFailStats}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Assigned Courses</CardTitle>
            <Link href="/courses" className="text-xs text-primary hover:underline">
              View courses
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {allocations.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No courses assigned for the current session yet.
              </p>
            ) : (
              allocations.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{a.course.code}</Badge>
                      <span className="font-medium text-sm">{a.course.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {a.course.level.name} &middot; {a.course.creditUnits} Credits &middot;{" "}
                      {a.semester.name}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/attendance?allocationId=${a.id}`}>Attendance</Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link href={`/results/entry?allocationId=${a.id}`}>Marks</Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Weekly Lectures
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingLectures.length === 0 ? (
                <p className="text-sm text-muted-foreground">No lectures scheduled.</p>
              ) : (
                upcomingLectures.slice(0, 5).map((l) => (
                  <div key={l.id} className="rounded-lg bg-muted/50 p-2.5 text-xs">
                    <p className="font-semibold">
                      {l.courseCode} &middot; {l.dayOfWeek}
                    </p>
                    <p className="text-muted-foreground">
                      {l.startTime}–{l.endTime} &middot; {l.venue}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-primary" />
                Recent Announcements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {announcements.length === 0 ? (
                <p className="text-sm text-muted-foreground">No announcements.</p>
              ) : (
                announcements.map((an) => (
                  <div key={an.id} className="border-b pb-2 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{an.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(an.publishedAt)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
