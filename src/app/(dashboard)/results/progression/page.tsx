import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RunProgressionButton } from "@/components/results/ResultsClient";
import { formatDate } from "@/lib/types";

export default async function ProgressionPage() {
  await requireRole([Role.ADMIN]);

  const [currentYear, records] = await Promise.all([
    prisma.academicYear.findFirst({ where: { isCurrent: true } }),
    prisma.progressionRecord.findMany({
      include: {
        student: true,
        academicYear: true,
        fromLevel: true,
        toLevel: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Progression & Promotion"
        description="Evaluate student CGPA and earned credits at the end of the academic year to promote, place on probation, repeat level, or graduate."
        actions={
          currentYear ? (
            <RunProgressionButton academicYearId={currentYear.id} />
          ) : undefined
        }
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Session</TableHead>
            <TableHead>Transition</TableHead>
            <TableHead>CGPA</TableHead>
            <TableHead>Decision</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <p className="font-medium">{r.student.firstName} {r.student.lastName}</p>
                <p className="font-mono text-xs text-muted-foreground">{r.student.matricule}</p>
              </TableCell>
              <TableCell>{r.academicYear.name}</TableCell>
              <TableCell>
                {r.fromLevel.name} &rarr; {r.toLevel.name}
              </TableCell>
              <TableCell className="font-semibold">{r.cgpa.toFixed(2)}</TableCell>
              <TableCell>
                <Badge
                  variant={
                    r.decision === "PROMOTED" || r.decision === "GRADUATED"
                      ? "success"
                      : r.decision === "PROBATION"
                        ? "warning"
                        : "destructive"
                  }
                >
                  {r.decision}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{formatDate(r.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
