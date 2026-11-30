import Link from "next/link";
import {
  Award,
  BookOpen,
  Wallet,
  FileText,
  CalendarClock,
  Download,
} from "lucide-react";
import { RegistrationStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateCgpa } from "@/lib/grading";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StudentAnalyticsCharts } from "@/components/charts/StudentAnalyticsCharts";
import { formatCurrencyXAF, formatDate } from "@/lib/types";

export default async function StudentDashboardPage() {
  const ctx = await requireRole([Role.STUDENT]);
  if (!ctx.studentId) {
    return (
      <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        Your student profile is not linked yet. Please contact the Registrar/Admin.
      </div>
    );
  }

  const [student, currentSemester, feeAccounts, notifications, summaries] = await Promise.all([
    prisma.student.findUnique({
      where: { id: ctx.studentId },
      include: {
        currentLevel: true,
        programme: { include: { department: { include: { faculty: true } } } },
        registrations: {
          where: { status: { not: RegistrationStatus.DROPPED } },
          include: {
            course: true,
            semester: true,
            result: true,
          },
        },
      },
    }),
    prisma.semester.findFirst({
      where: { isCurrent: true },
      include: { academicYear: true },
    }),
    prisma.studentFeeAccount.findMany({
      where: { studentId: ctx.studentId },
    }),
    prisma.notification.findMany({
      where: { userId: ctx.userId },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
    prisma.semesterSummary.findMany({
      where: { studentId: ctx.studentId },
      include: { semester: true },
      orderBy: { semester: { startDate: "asc" } },
    }),
  ]);

  if (!student) return null;

  const currentRegs = currentSemester
    ? student.registrations.filter((r) => r.semesterId === currentSemester.id)
    : student.registrations;

  const publishedResults = student.registrations.filter(
    (r) => r.result?.status === ResultStatus.PUBLISHED
  );

  const cgpaRes = calculateCgpa(
    publishedResults.map((r) => ({
      courseId: r.courseId,
      creditUnits: r.course.creditUnits,
      gradePoint: r.result!.gradePoint,
      totalScore: r.result!.totalScore,
      isPassed: r.result!.isPassed,
    }))
  );

  const outstandingFees = feeAccounts.reduce(
    (sum, a) => sum + Math.max(0, a.balance),
    0
  );

  const registeredCredits = currentRegs.reduce(
    (sum, r) => sum + r.course.creditUnits,
    0
  );

  const currentCourseIds = currentRegs.map((r) => r.courseId);

  const [upcomingExams, pendingAssignments] = await Promise.all([
    currentSemester && currentCourseIds.length > 0
      ? prisma.examTimetable.findMany({
          where: {
            semesterId: currentSemester.id,
            courseId: { in: currentCourseIds },
            examDate: { gte: new Date() },
          },
          include: { course: true },
          orderBy: { examDate: "asc" },
          take: 4,
        })
      : [],
    currentSemester && currentCourseIds.length > 0
      ? prisma.assignment.findMany({
          where: {
            courseAllocation: {
              semesterId: currentSemester.id,
              courseId: { in: currentCourseIds },
            },
            dueDate: { gte: new Date() },
          },
          include: { courseAllocation: { include: { course: true } } },
          orderBy: { dueDate: "asc" },
          take: 4,
        })
      : [],
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${student.firstName}`}
        description={`${student.matricule} · ${student.programme.name} (${student.currentLevel.name}) · ${student.programme.department.faculty.name}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/student/registration">Register Courses</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/student/finance">Pay Tuition</Link>
            </Button>
            <Button asChild size="sm">
              <a href={`/api/pdf/transcript/${student.id}`}>
                <Download className="h-4 w-4" />
                Transcript PDF
              </a>
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Cumulative GPA (CGPA)"
          value={`${cgpaRes.cgpa.toFixed(2)} / 4.00`}
          subtitle={`${cgpaRes.creditsEarned} credits earned`}
          icon={<Award className="h-5 w-5" />}
          accentClass="bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
        />
        <StatCard
          title="Registered Courses"
          value={currentRegs.length}
          subtitle={`${registeredCredits} credit units this semester`}
          icon={<BookOpen className="h-5 w-5" />}
          accentClass="bg-blue-500/15 text-blue-600 dark:text-blue-400"
        />
        <StatCard
          title="Outstanding Fees"
          value={formatCurrencyXAF(outstandingFees)}
          subtitle={outstandingFees === 0 ? "Account cleared" : "Pay via MoMo / Orange"}
          icon={<Wallet className="h-5 w-5" />}
          accentClass={
            outstandingFees > 0
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
          }
        />
        <StatCard
          title="Academic Standing"
          value={student.academicStatus}
          subtitle={student.currentLevel.name}
          icon={<FileText className="h-5 w-5" />}
          accentClass="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        />
      </div>

      <StudentAnalyticsCharts
        gpaTrend={summaries.map((s) => ({
          semester: s.semester.name.replace(/\s+\d{4}\/\d{4}/, ""),
          gpa: s.semesterGpa,
          cgpa: s.cgpa,
        }))}
        courseScores={publishedResults.map((r) => ({
          code: r.course.code,
          ca: r.result!.caScore,
          exam: r.result!.examScore,
        }))}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Registered Courses & Latest Results */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Current Semester Courses</CardTitle>
            <Link
              href="/student/registration"
              className="text-xs text-primary hover:underline"
            >
              Manage Registration
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {currentRegs.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No courses registered yet for this semester.
              </p>
            ) : (
              currentRegs.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{r.course.code}</Badge>
                      <span className="text-sm font-medium">{r.course.title}</span>
                      {r.isCarryover && <Badge variant="warning">Carryover</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {r.course.creditUnits} Credits &middot; {r.course.courseType}
                    </p>
                  </div>
                  {r.result?.status === ResultStatus.PUBLISHED ? (
                    <Badge variant={r.result.isPassed ? "success" : "destructive"}>
                      {r.result.totalScore}/100 ({r.result.letterGrade})
                    </Badge>
                  ) : (
                    <Badge variant="outline">In Progress</Badge>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Right Column: Upcoming Exams, Assignments, Notifications */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Upcoming Exams &amp; Deadlines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingExams.length === 0 && pendingAssignments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No upcoming exams or assignment deadlines.
                </p>
              ) : (
                <>
                  {upcomingExams.map((e) => (
                    <div key={e.id} className="rounded-lg bg-muted/50 p-2.5 text-xs">
                      <p className="font-semibold">
                        Exam: {e.course.code} &middot; {formatDate(e.examDate)}
                      </p>
                      <p className="text-muted-foreground">
                        {e.startTime}–{e.endTime} &middot; {e.venue}
                      </p>
                    </div>
                  ))}
                  {pendingAssignments.map((a) => (
                    <div key={a.id} className="rounded-lg bg-muted/50 p-2.5 text-xs">
                      <p className="font-semibold">
                        Assignment: {a.title} ({a.courseAllocation.course.code})
                      </p>
                      <p className="text-muted-foreground">
                        Due {formatDate(a.dueDate)}
                      </p>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Notifications</CardTitle>
              <Link href="/notifications" className="text-xs text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {notifications.length === 0 ? (
                <p className="text-sm text-muted-foreground">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="border-b pb-2 last:border-0 last:pb-0">
                    <p className="text-xs font-semibold">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.message}</p>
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
