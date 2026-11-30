import { Download } from "lucide-react";
import { PaymentStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VerifyPaymentButton } from "@/components/finance/FinanceClient";
import { formatCurrencyXAF, formatDateTime } from "@/lib/types";

export default async function AdminPaymentsLedgerPage() {
  await requireRole([Role.ADMIN]);

  const payments = await prisma.payment.findMany({
    include: { student: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments Ledger & Verification"
        description="Audit MTN Mobile Money and Orange Money transactions, verify pending payments, and download official receipts."
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Method &amp; Phone</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Ref / Receipt</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <p className="font-medium">{p.student.firstName} {p.student.lastName}</p>
                <p className="font-mono text-xs text-muted-foreground">{p.student.matricule}</p>
              </TableCell>
              <TableCell>
                <p className="text-sm font-medium">
                  {p.method === "MTN_MOMO" ? "MTN MoMo" : "Orange Money"}
                </p>
                <p className="text-xs text-muted-foreground">{p.phoneNumber}</p>
              </TableCell>
              <TableCell className="font-semibold">{formatCurrencyXAF(p.amount)}</TableCell>
              <TableCell className="font-mono text-xs">
                {p.receiptNumber ?? p.providerRef ?? "—"}
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    p.status === PaymentStatus.SUCCESS
                      ? "success"
                      : p.status === PaymentStatus.PENDING
                        ? "warning"
                        : "destructive"
                  }
                >
                  {p.status}
                </Badge>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDateTime(p.createdAt)}
              </TableCell>
              <TableCell className="text-right">
                {p.status === PaymentStatus.SUCCESS ? (
                  <Button asChild size="sm" variant="outline">
                    <a href={`/api/pdf/receipt/${p.id}`}>
                      <Download className="h-3.5 w-3.5" />
                      Receipt
                    </a>
                  </Button>
                ) : p.status === PaymentStatus.PENDING ? (
                  <VerifyPaymentButton paymentId={p.id} />
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
