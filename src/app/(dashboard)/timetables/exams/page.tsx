import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CreateExamTimetableButton,
  DeleteExamSlotBtn,
} from "@/components/operations/OperationsClient";
import { formatDate } from "@/lib/types";

export default async function ExamTimetablesPage() {
  const ctx = await requireAuth();

  let where: object = {};
  if (ctx.role === Role.STUDENT && ctx.studentId) {
    const regs = await prisma.courseRegistration.findMany({
      where: { studentId: ctx.studentId, status: "REGISTERED" },
      select: { courseId: true, semesterId: true },
    });
    where = regs.length > 0 ? { OR: regs } : { id: "__none__" };
  }

  const [exams, courses, semesters] = await Promise.all([
    prisma.examTimetable.findMany({
      where,
      include: { course: true, semester: { include: { academicYear: true } } },
      orderBy: [{ examDate: "asc" }, { startTime: "asc" }],
    }),
    ctx.role === Role.ADMIN ? prisma.course.findMany({ orderBy: { code: "asc" } }) : [],
    ctx.role === Role.ADMIN ? prisma.semester.findMany({ orderBy: { startDate: "desc" } }) : [],
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination Timetables"
        description="Official semester examination dates, times, and halls."
        actions={
          ctx.role === Role.ADMIN ? (
            <CreateExamTimetableButton courses={courses} semesters={semesters} />
          ) : undefined
        }
      />

      {exams.length === 0 ? (
        <EmptyState title="No examinations scheduled" description="Upcoming examination slots will appear here." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Semester</TableHead>
              <TableHead>Venue</TableHead>
              {ctx.role === Role.ADMIN && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {exams.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium">{formatDate(e.examDate)}</TableCell>
                <TableCell className="font-mono text-xs">{e.startTime} – {e.endTime}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="mr-2">{e.course.code}</Badge>
                  {e.course.title}
                </TableCell>
                <TableCell className="text-muted-foreground">{e.semester.name}</TableCell>
                <TableCell>{e.venue}</TableCell>
                {ctx.role === Role.ADMIN && (
                  <TableCell className="text-right">
                    <DeleteExamSlotBtn id={e.id} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
