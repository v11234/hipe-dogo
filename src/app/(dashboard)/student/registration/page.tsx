import { RegistrationStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropCourseBtn, RegisterCourseBtn } from "@/components/operations/OperationsClient";

export default async function StudentRegistrationPage() {
  const ctx = await requireRole([Role.STUDENT]);
  if (!ctx.studentId) return null;

  const [student, currentSemester] = await Promise.all([
    prisma.student.findUnique({
      where: { id: ctx.studentId },
      include: { programme: true, currentLevel: true },
    }),
    prisma.semester.findFirst({
      where: { isCurrent: true },
      include: { academicYear: true },
    }),
  ]);

  if (!student || !currentSemester) {
    return (
      <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        No active semester is currently configured for course registration.
      </div>
    );
  }

  const [myRegs, availableCourses, pastResults] = await Promise.all([
    prisma.courseRegistration.findMany({
      where: {
        studentId: student.id,
        semesterId: currentSemester.id,
        status: RegistrationStatus.REGISTERED,
      },
      include: { course: true },
    }),
    prisma.course.findMany({
      where: {
        isActive: true,
        semesterType: currentSemester.type,
      },
      include: {
        level: true,
        prerequisites: { include: { prerequisite: true } },
      },
      orderBy: [{ level: { order: "asc" } }, { code: "asc" }],
    }),
    prisma.courseResult.findMany({
      where: {
        status: ResultStatus.PUBLISHED,
        registration: { studentId: student.id },
      },
      include: { registration: true },
    }),
  ]);

  const registeredIds = new Set(myRegs.map((r) => r.courseId));
  const passedIds = new Set(
    pastResults.filter((r) => r.isPassed).map((r) => r.registration.courseId)
  );
  const failedIds = new Set(
    pastResults
      .filter((r) => !r.isPassed && !passedIds.has(r.registration.courseId))
      .map((r) => r.registration.courseId)
  );

  const totalCredits = myRegs.reduce((sum, r) => sum + r.course.creditUnits, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Registration"
        description={`${currentSemester.academicYear.name} · ${currentSemester.name} · Credit Limit: ${currentSemester.minCredits}–${currentSemester.maxCredits} units`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Registration Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={currentSemester.registrationOpen ? "success" : "destructive"}>
              {currentSemester.registrationOpen ? "Open" : "Closed"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Registered Credits</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {totalCredits} / {currentSemester.maxCredits}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Courses Selected</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{myRegs.length}</CardContent>
        </Card>
      </div>

      {/* Registered Courses */}
      <Card>
        <CardHeader>
          <CardTitle>My Registered Courses</CardTitle>
        </CardHeader>
        <CardContent>
          {myRegs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No courses registered yet.</p>
          ) : (
            <div className="divide-y">
              {myRegs.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono text-xs font-semibold mr-2">{r.course.code}</span>
                    <span className="text-sm font-medium">{r.course.title}</span>
                    <span className="ml-2 text-xs text-muted-foreground">({r.course.creditUnits} cr)</span>
                    {r.isCarryover && <Badge variant="warning" className="ml-2">Carryover</Badge>}
                  </div>
                  {currentSemester.registrationOpen && <DropCourseBtn registrationId={r.id} />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Courses */}
      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Course Title</TableHead>
            <TableHead>Level</TableHead>
            <TableHead>Credits</TableHead>
            <TableHead>Prerequisites</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {availableCourses.map((c) => {
            const isRegistered = registeredIds.has(c.id);
            const isPassed = passedIds.has(c.id);
            const isCarryover = failedIds.has(c.id);

            return (
              <TableRow key={c.id}>
                <TableCell className="font-mono text-xs font-semibold">{c.code}</TableCell>
                <TableCell className="font-medium">
                  {c.title}
                  {isCarryover && <Badge variant="warning" className="ml-2">Carryover</Badge>}
                </TableCell>
                <TableCell>{c.level.name}</TableCell>
                <TableCell>{c.creditUnits}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {c.prerequisites.length === 0
                    ? "None"
                    : c.prerequisites.map((p) => p.prerequisite.code).join(", ")}
                </TableCell>
                <TableCell className="text-right">
                  {isPassed ? (
                    <Badge variant="success">Passed</Badge>
                  ) : isRegistered ? (
                    <Badge variant="info">Registered</Badge>
                  ) : (
                    <RegisterCourseBtn courseId={c.id} semesterId={currentSemester.id} />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </DataTable>
    </div>
  );
}
