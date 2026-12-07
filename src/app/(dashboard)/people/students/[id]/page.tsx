import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Award, Wallet, BookOpen, CheckSquare } from "lucide-react";
import { PaymentStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateCgpa } from "@/lib/grading";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DeleteStudentBtn,
  EditStudentButton,
  ResetPasswordButton,
} from "@/components/people/PeopleForms";
import { formatCurrencyXAF, formatDate, formatDateTime } from "@/lib/types";

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole([Role.ADMIN]);
  const { id } = await params;

  const [student, programmes, levels] = await Promise.all([
    prisma.student.findUnique({
      where: { id },
      include: {
        user: true,
        currentLevel: true,
        admissionYear: true,
        programme: { include: { department: { include: { faculty: true } } } },
        registrations: {
          include: {
            course: true,
            semester: { include: { academicYear: true } },
            result: true,
          },
          orderBy: { registeredAt: "desc" },
        },
        feeAccounts: {
          include: { academicYear: true, scholarships: true },
          orderBy: { academicYear: { startDate: "desc" } },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
        attendanceRecords: true,
      },
    }),
    prisma.programme.findMany({ orderBy: { name: "asc" } }),
    prisma.academicLevel.findMany({ orderBy: { order: "asc" } }),
  ]);

  if (!student) notFound();

  const published = student.registrations.filter(
    (r) => r.result?.status === ResultStatus.PUBLISHED
  );
  const cgpa = calculateCgpa(
    published.map((r) => ({
      courseId: r.courseId,
      creditUnits: r.course.creditUnits,
      gradePoint: r.result!.gradePoint,
      totalScore: r.result!.totalScore,
      isPassed: r.result!.isPassed,
    }))
  );

  const totalBalance = student.feeAccounts.reduce(
    (sum, a) => sum + Math.max(0, a.balance),
    0
  );
  const totalAttendance = student.attendanceRecords.length;
  const presentCount = student.attendanceRecords.filter(
    (a) => a.status === "PRESENT" || a.status === "LATE"
  ).length;
  const attendancePct =
    totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 100;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/people/students">
            <ArrowLeft className="h-4 w-4" />
            Back to Students
          </Link>
        </Button>
      </div>

      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={`${student.matricule} · ${student.programme.name} (${student.currentLevel.name}) · ${student.programme.department.faculty.name}`}
        actions={
          <>
            <EditStudentButton
              student={student}
              programmes={programmes}
              levels={levels}
              label="Edit Student"
            />
            <ResetPasswordButton
              userId={student.userId}
              userName={`${student.firstName} ${student.lastName}`}
            />
            <Button asChild size="sm">
              <a href={`/api/pdf/transcript/${student.id}`}>
                <Download className="h-4 w-4" />
                Transcript PDF
              </a>
            </Button>
            <DeleteStudentBtn
              id={student.id}
              studentName={`${student.firstName} ${student.lastName}`}
              redirectTo="/people/students"
            />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Cumulative GPA"
          value={`${cgpa.cgpa.toFixed(2)} / 4.00`}
          subtitle={`${cgpa.creditsEarned} credits earned`}
          icon={<Award className="h-5 w-5" />}
        />
        <StatCard
          title="Courses Registered"
          value={student.registrations.length}
          subtitle={`${cgpa.failedCourseIds.length} active carryover(s)`}
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          title="Outstanding Fees"
          value={formatCurrencyXAF(totalBalance)}
          subtitle={`${student.payments.length} payment(s) recorded`}
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          title="Attendance Rate"
          value={`${attendancePct}%`}
          subtitle={`${presentCount}/${totalAttendance} sessions`}
          icon={<CheckSquare className="h-5 w-5" />}
        />
      </div>

      {/* Personal & Academic Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal &amp; Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Matriculation No</span>
              <span className="font-mono font-semibold">{student.matricule}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span>{student.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Username</span>
              <span className="font-mono text-xs">{student.user.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phone</span>
              <span>{student.phone ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Address</span>
              <span>{student.address ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sex / Date of Birth</span>
              <span>
                {student.sex} &middot; {formatDate(student.dob)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Academic Enrollment Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Faculty</span>
              <span className="font-medium">{student.programme.department.faculty.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Department</span>
              <span>{student.programme.department.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Programme</span>
              <span>{student.programme.name} ({student.programme.degreeType})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current Level</span>
              <span>{student.currentLevel.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Admission Year</span>
              <span>{student.admissionYear.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Academic Standing</span>
              <Badge
                variant={
                  student.academicStatus === "ACTIVE" ||
                  student.academicStatus === "GRADUATED"
                    ? "success"
                    : "warning"
                }
              >
                {student.academicStatus}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Course Registrations & Results */}
      <Card>
        <CardHeader>
          <CardTitle>Course Registrations &amp; Examination Results</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable>
            <TableHeader>
              <TableRow>
                <TableHead>Semester</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>CA / Exam</TableHead>
                <TableHead>Total /100</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {student.registrations.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.semester.academicYear.name} &middot; {r.semester.name}
                  </TableCell>
                  <TableCell className="font-medium">
                    <Badge variant="secondary" className="mr-2">{r.course.code}</Badge>
                    {r.course.title}
                    {r.isCarryover && <Badge variant="warning" className="ml-2">Carryover</Badge>}
                  </TableCell>
                  <TableCell>{r.course.creditUnits}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.result ? `${r.result.caScore} / ${r.result.examScore}` : "—"}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {r.result ? r.result.totalScore.toFixed(2) : "—"}
                  </TableCell>
                  <TableCell>
                    {r.result ? (
                      <Badge variant={r.result.isPassed ? "success" : "destructive"}>
                        {r.result.letterGrade}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.result?.status ?? r.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        </CardContent>
      </Card>

      {/* Financial Ledger */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Receipt / Ref</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {student.payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(p.createdAt)}
                  </TableCell>
                  <TableCell>
                    {p.method === "MTN_MOMO" ? "MTN MoMo" : "Orange Money"} ({p.phoneNumber})
                  </TableCell>
                  <TableCell className="font-semibold">{formatCurrencyXAF(p.amount)}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {p.receiptNumber ?? p.providerRef ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        p.status === PaymentStatus.SUCCESS
                          ? "success"
                          : p.status === PaymentStatus.PENDING
                            ? "warning"
                            : "destructive"
                      }
                    >
                      {p.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {p.status === PaymentStatus.SUCCESS && (
                      <Button asChild size="sm" variant="outline">
                        <a href={`/api/pdf/receipt/${p.id}`}>
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </a>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        </CardContent>
      </Card>
    </div>
  );
}
