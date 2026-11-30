import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateFacultyButton, DeleteFacultyBtn } from "@/components/academics/AcademicForms";

export default async function FacultiesPage() {
  await requireRole([Role.ADMIN]);

  const faculties = await prisma.faculty.findMany({
    include: { _count: { select: { departments: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculties"
        description="Manage university faculties and deans."
        actions={<CreateFacultyButton />}
      />

      {faculties.length === 0 ? (
        <EmptyState title="No faculties configured" description="Create your first faculty to organize departments and programmes." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Faculty Name</TableHead>
              <TableHead>Dean</TableHead>
              <TableHead>Departments</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {faculties.map((f) => (
              <TableRow key={f.id}>
                <TableCell><Badge variant="secondary">{f.code}</Badge></TableCell>
                <TableCell className="font-medium">{f.name}</TableCell>
                <TableCell className="text-muted-foreground">{f.deanName ?? "—"}</TableCell>
                <TableCell>{f._count.departments}</TableCell>
                <TableCell className="text-right">
                  <DeleteFacultyBtn id={f.id} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
