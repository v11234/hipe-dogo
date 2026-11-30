import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CreateClassTimetableButton,
  DeleteClassSlotBtn,
} from "@/components/operations/OperationsClient";

export default async function ClassTimetablesPage() {
  const ctx = await requireAuth();

  let where: object = {};
  if (ctx.role === Role.LECTURER && ctx.lecturerId) {
    where = { courseAllocation: { lecturerId: ctx.lecturerId } };
  } else if (ctx.role === Role.STUDENT && ctx.studentId) {
    const regs = await prisma.courseRegistration.findMany({
      where: { studentId: ctx.studentId, status: "REGISTERED" },
      select: { courseId: true, semesterId: true },
    });
    where =
      regs.length > 0
        ? { courseAllocation: { OR: regs } }
        : { id: "__none__" };
  }

  const [slots, allocations] = await Promise.all([
    prisma.classTimetable.findMany({
      where,
      include: {
        courseAllocation: {
          include: { course: true, lecturer: true, semester: true },
        },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    }),
    ctx.role === Role.ADMIN
      ? prisma.courseAllocation.findMany({
          include: { course: true, lecturer: true, semester: true },
        })
      : [],
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lecture Timetables"
        description="Weekly university lecture schedule by course, lecturer, and venue."
        actions={
          ctx.role === Role.ADMIN ? (
            <CreateClassTimetableButton
              allocations={allocations.map((a) => ({
                id: a.id,
                label: `${a.course.code} (${a.lecturer.lastName}) — ${a.semester.name}`,
              }))}
            />
          ) : undefined
        }
      />

      {slots.length === 0 ? (
        <EmptyState title="No lectures scheduled" description="Lecture timetable entries will appear here." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Day</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Lecturer</TableHead>
              <TableHead>Venue</TableHead>
              {ctx.role === Role.ADMIN && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {slots.map((s) => (
              <TableRow key={s.id}>
                <TableCell><Badge variant="secondary">{s.dayOfWeek}</Badge></TableCell>
                <TableCell className="font-mono text-xs">{s.startTime} – {s.endTime}</TableCell>
                <TableCell className="font-medium">
                  {s.courseAllocation.course.code} — {s.courseAllocation.course.title}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {s.courseAllocation.lecturer.title} {s.courseAllocation.lecturer.firstName}{" "}
                  {s.courseAllocation.lecturer.lastName}
                </TableCell>
                <TableCell>{s.venue}</TableCell>
                {ctx.role === Role.ADMIN && (
                  <TableCell className="text-right">
                    <DeleteClassSlotBtn id={s.id} />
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
