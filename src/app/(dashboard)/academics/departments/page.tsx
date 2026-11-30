import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateDepartmentButton, DeleteDepartmentBtn } from "@/components/academics/AcademicForms";

export default async function DepartmentsPage() {
  await requireRole([Role.ADMIN]);

  const [departments, faculties] = await Promise.all([
    prisma.department.findMany({
      include: {
        faculty: true,
        _count: { select: { programmes: true, lecturers: true, courses: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.faculty.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Manage academic departments within university faculties."
        actions={<CreateDepartmentButton faculties={faculties} />}
      />

      {departments.length === 0 ? (
        <EmptyState title="No departments configured" description="Add departments under your faculties." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Faculty</TableHead>
              <TableHead>Head</TableHead>
              <TableHead>Programmes / Courses</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((d) => (
              <TableRow key={d.id}>
                <TableCell><Badge variant="secondary">{d.code}</Badge></TableCell>
                <TableCell className="font-medium">{d.name}</TableCell>
                <TableCell className="text-muted-foreground">{d.faculty.code}</TableCell>
                <TableCell className="text-muted-foreground">{d.headName ?? "—"}</TableCell>
                <TableCell>
                  {d._count.programmes} prog &middot; {d._count.courses} courses
                </TableCell>
                <TableCell className="text-right">
                  <DeleteDepartmentBtn id={d.id} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
