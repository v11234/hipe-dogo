import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrencyXAF } from "@/lib/types";

export default async function StudentFeeAccountsPage() {
  await requireRole([Role.ADMIN]);

  const accounts = await prisma.studentFeeAccount.findMany({
    include: { student: { include: { programme: true } }, academicYear: true },
    orderBy: { balance: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Fee Accounts"
        description="Monitor billed tuition, scholarships/discounts, verified payments, and outstanding balances."
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Session</TableHead>
            <TableHead>Billed</TableHead>
            <TableHead>Discount</TableHead>
            <TableHead>Paid</TableHead>
            <TableHead>Balance</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((a) => (
            <TableRow key={a.id}>
              <TableCell>
                <p className="font-medium">{a.student.firstName} {a.student.lastName}</p>
                <p className="font-mono text-xs text-muted-foreground">{a.student.matricule}</p>
              </TableCell>
              <TableCell>{a.academicYear.name}</TableCell>
              <TableCell>{formatCurrencyXAF(a.totalBilled)}</TableCell>
              <TableCell className="text-emerald-600">{formatCurrencyXAF(a.totalDiscount)}</TableCell>
              <TableCell>{formatCurrencyXAF(a.totalPaid)}</TableCell>
              <TableCell className="font-semibold">{formatCurrencyXAF(a.balance)}</TableCell>
              <TableCell>
                <Badge variant={a.balance === 0 ? "success" : "warning"}>
                  {a.balance === 0 ? "Cleared" : "Owing"}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
