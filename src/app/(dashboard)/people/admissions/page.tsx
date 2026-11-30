import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CreateAdmissionButton,
  AdmissionReviewButtons,
} from "@/components/people/PeopleForms";
import { formatDate } from "@/lib/types";

export default async function AdmissionsPage() {
  await requireRole([Role.ADMIN]);

  const [admissions, programmes, levels, years] = await Promise.all([
    prisma.admission.findMany({
      include: { programme: true, level: true, academicYear: true, student: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.programme.findMany({ orderBy: { name: "asc" } }),
    prisma.academicLevel.findMany({ orderBy: { order: "asc" } }),
    prisma.academicYear.findMany({ orderBy: { startDate: "desc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Admissions"
        description="Manage student admissions, auto-generate matriculation numbers, and initialize fee accounts on approval."
        actions={
          <CreateAdmissionButton
            programmes={programmes}
            levels={levels}
            years={years}
          />
        }
      />

      {admissions.length === 0 ? (
        <EmptyState title="No admission records" description="Create an admission record to enroll new students." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>App No.</TableHead>
              <TableHead>Applicant</TableHead>
              <TableHead>Programme &amp; Level</TableHead>
              <TableHead>Session</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Matricule</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {admissions.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-mono text-xs">{a.applicationNo}</TableCell>
                <TableCell>
                  <p className="font-medium">{a.firstName} {a.lastName}</p>
                  <p className="text-xs text-muted-foreground">{a.email}</p>
                </TableCell>
                <TableCell>
                  {a.programme.name} &middot; {a.level.name}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {a.academicYear.name} ({formatDate(a.createdAt)})
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      a.status === "APPROVED"
                        ? "success"
                        : a.status === "REJECTED"
                          ? "destructive"
                          : "warning"
                    }
                  >
                    {a.status}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {a.student?.matricule ?? "—"}
                </TableCell>
                <TableCell className="text-right">
                  {a.status === "PENDING" ? (
                    <AdmissionReviewButtons admissionId={a.id} />
                  ) : (
                    <span className="text-xs text-muted-foreground">Reviewed</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
