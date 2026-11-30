import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AllocateCourseButton, DeleteAllocationBtn } from "@/components/courses/CourseForms";

export default async function CourseAllocationsPage() {
  await requireRole([Role.ADMIN]);

  const [allocations, courses, lecturers, semesters] = await Promise.all([
    prisma.courseAllocation.findMany({
      include: {
        course: { include: { level: true } },
        lecturer: true,
        semester: { include: { academicYear: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.course.findMany({ orderBy: { code: "asc" } }),
    prisma.lecturer.findMany({ orderBy: { lastName: "asc" } }),
    prisma.semester.findMany({ orderBy: { startDate: "desc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Allocations"
        description="Assign lecturers to university courses for each academic semester."
        actions={
          <AllocateCourseButton
            courses={courses}
            lecturers={lecturers}
            semesters={semesters}
          />
        }
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Course</TableHead>
            <TableHead>Lecturer</TableHead>
            <TableHead>Semester</TableHead>
            <TableHead>Level</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {allocations.map((a) => (
            <TableRow key={a.id}>
              <TableCell className="font-medium">
                <Badge variant="secondary" className="mr-2">{a.course.code}</Badge>
                {a.course.title}
              </TableCell>
              <TableCell>
                {a.lecturer.title} {a.lecturer.firstName} {a.lecturer.lastName}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {a.semester.academicYear.name} &middot; {a.semester.name}
              </TableCell>
              <TableCell>{a.course.level.name}</TableCell>
              <TableCell className="text-right">
                <DeleteAllocationBtn id={a.id} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
