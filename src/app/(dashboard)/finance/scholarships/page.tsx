import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AwardScholarshipButton } from "@/components/finance/FinanceClient";
import { formatCurrencyXAF, formatDate } from "@/lib/types";

export default async function ScholarshipsPage() {
  await requireRole([Role.ADMIN]);

  const [awards, accounts] = await Promise.all([
    prisma.scholarshipAward.findMany({
      include: {
        feeAccount: { include: { student: true, academicYear: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.studentFeeAccount.findMany({
      include: { student: true, academicYear: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scholarships & Discounts"
        description="Award merit scholarships, bursaries, and fee discounts directly to student accounts."
        actions={
          accounts.length > 0 ? (
            <AwardScholarshipButton
              accounts={accounts.map((a) => ({
                id: a.id,
                label: `${a.student.matricule} — ${a.student.firstName} ${a.student.lastName} (${a.academicYear.name})`,
              }))}
            />
          ) : undefined
        }
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Scholarship</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {awards.map((aw) => (
            <TableRow key={aw.id}>
              <TableCell>
                <p className="font-medium">
                  {aw.feeAccount.student.firstName} {aw.feeAccount.student.lastName}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {aw.feeAccount.student.matricule}
                </p>
              </TableCell>
              <TableCell className="font-medium">{aw.name}</TableCell>
              <TableCell className="font-semibold text-emerald-600">
                {formatCurrencyXAF(aw.amount)}
              </TableCell>
              <TableCell className="text-muted-foreground">{aw.reason ?? "—"}</TableCell>
              <TableCell className="text-muted-foreground">{formatDate(aw.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
