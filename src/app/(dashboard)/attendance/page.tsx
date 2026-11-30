import Link from "next/link";
import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RecordAttendanceForm } from "@/components/operations/OperationsClient";
import { formatDate } from "@/lib/types";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ allocationId?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await requireAuth();

  if (ctx.role === Role.STUDENT && ctx.studentId) {
    const records = await prisma.attendanceRecord.findMany({
      where: { studentId: ctx.studentId },
      include: {
        session: {
          include: { courseAllocation: { include: { course: true } } },
        },
      },
      orderBy: { session: { date: "desc" } },
    });

    const presentCount = records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
    const pct = records.length > 0 ? Math.round((presentCount / records.length) * 100) : 100;

    return (
      <div className="space-y-6">
        <PageHeader
          title="My Attendance Records"
          description={`Overall Attendance Rate: ${pct}% (${presentCount}/${records.length} sessions)`}
        />
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Topic</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{formatDate(r.session.date)}</TableCell>
                <TableCell className="font-medium">
                  {r.session.courseAllocation.course.code} — {r.session.courseAllocation.course.title}
                </TableCell>
                <TableCell className="text-muted-foreground">{r.session.topic ?? "—"}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      r.status === "PRESENT"
                        ? "success"
                        : r.status === "LATE" || r.status === "EXCUSED"
                          ? "warning"
                          : "destructive"
                    }
                  >
                    {r.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      </div>
    );
  }

  // Lecturer / Admin view
  const allocations = await prisma.courseAllocation.findMany({
    where: ctx.role === Role.LECTURER && ctx.lecturerId ? { lecturerId: ctx.lecturerId } : {},
    include: { course: true, semester: true },
  });

  const selectedId = sp.allocationId || allocations[0]?.id;
  const selectedAlloc = allocations.find((a) => a.id === selectedId);

  const enrolledStudents = selectedAlloc
    ? await prisma.courseRegistration.findMany({
        where: {
          courseId: selectedAlloc.courseId,
          semesterId: selectedAlloc.semesterId,
          status: "REGISTERED",
        },
        include: { student: true },
        orderBy: { student: { lastName: "asc" } },
      })
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        description="Select a course allocation to record lecture attendance."
      />

      <div className="flex flex-wrap gap-2">
        {allocations.map((a) => (
          <Link
            key={a.id}
            href={`/attendance?allocationId=${a.id}`}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
              a.id === selectedId
                ? "bg-primary text-primary-foreground"
                : "bg-card hover:bg-accent"
            }`}
          >
            {a.course.code} — {a.semester.name}
          </Link>
        ))}
      </div>

      {selectedAlloc ? (
        <RecordAttendanceForm
          courseAllocationId={selectedAlloc.id}
          students={enrolledStudents.map((r) => ({
            id: r.student.id,
            matricule: r.student.matricule,
            name: `${r.student.firstName} ${r.student.lastName}`,
          }))}
        />
      ) : (
        <p className="text-sm text-muted-foreground">No course allocations available.</p>
      )}
    </div>
  );
}
