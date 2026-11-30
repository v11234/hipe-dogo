import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateProgrammeButton, DeleteProgrammeBtn } from "@/components/academics/AcademicForms";

export default async function ProgrammesPage() {
  await requireRole([Role.ADMIN]);

  const [programmes, departments] = await Promise.all([
    prisma.programme.findMany({
      include: {
        department: { include: { faculty: true } },
        _count: { select: { students: true, courses: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Programmes"
        description="Configure degree programmes, durations, and graduation credit requirements."
        actions={<CreateProgrammeButton departments={departments} />}
      />

      {programmes.length === 0 ? (
        <EmptyState title="No programmes yet" description="Create degree programmes inside departments." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Programme</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Grad Credits</TableHead>
              <TableHead>Students</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {programmes.map((p) => (
              <TableRow key={p.id}>
                <TableCell><Badge variant="secondary">{p.code}</Badge></TableCell>
                <TableCell className="font-medium">
                  {p.name} <span className="text-xs text-muted-foreground">({p.degreeType})</span>
                </TableCell>
                <TableCell className="text-muted-foreground">{p.department.name}</TableCell>
                <TableCell>{p.durationYears} yrs</TableCell>
                <TableCell>{p.minCreditsToGraduate} cr</TableCell>
                <TableCell>{p._count.students}</TableCell>
                <TableCell className="text-right">
                  <DeleteProgrammeBtn id={p.id} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
