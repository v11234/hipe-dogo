import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreateLevelButton, DeleteLevelBtn } from "@/components/academics/AcademicForms";

export default async function LevelsPage() {
  await requireRole([Role.ADMIN]);

  const levels = await prisma.academicLevel.findMany({
    include: { _count: { select: { students: true, courses: true } } },
    orderBy: { order: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Levels"
        description="Configure undergraduate and postgraduate progression levels (e.g., Level 100–500)."
        actions={<CreateLevelButton />}
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Level Name</TableHead>
            <TableHead>Students</TableHead>
            <TableHead>Courses</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {levels.map((l) => (
            <TableRow key={l.id}>
              <TableCell>{l.order}</TableCell>
              <TableCell><Badge variant="secondary">{l.code}</Badge></TableCell>
              <TableCell className="font-medium">{l.name}</TableCell>
              <TableCell>{l._count.students}</TableCell>
              <TableCell>{l._count.courses}</TableCell>
              <TableCell className="text-right">
                <DeleteLevelBtn id={l.id} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
