import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropCourseBtn } from "@/components/operations/OperationsClient";
import { formatDate } from "@/lib/types";

export default async function AdminRegistrationsPage() {
  await requireRole([Role.ADMIN]);

  const registrations = await prisma.courseRegistration.findMany({
    include: {
      student: true,
      course: true,
      semester: { include: { academicYear: true } },
    },
    orderBy: { registeredAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Course Registrations"
        description="Monitor and manage all student course registrations across semesters."
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Course</TableHead>
            <TableHead>Semester</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Registered</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {registrations.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <p className="font-medium">{r.student.firstName} {r.student.lastName}</p>
                <p className="font-mono text-xs text-muted-foreground">{r.student.matricule}</p>
              </TableCell>
              <TableCell>
                <Badge variant="secondary" className="mr-2">{r.course.code}</Badge>
                {r.course.title}
                {r.isCarryover && <Badge variant="warning" className="ml-2">Carryover</Badge>}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {r.semester.academicYear.name} &middot; {r.semester.name}
              </TableCell>
              <TableCell>
                <Badge variant={r.status === "REGISTERED" ? "success" : "secondary"}>
                  {r.status}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{formatDate(r.registeredAt)}</TableCell>
              <TableCell className="text-right">
                {r.status === "REGISTERED" && <DropCourseBtn registrationId={r.id} />}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
