import { Download } from "lucide-react";
import { PaymentStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PayWithMobileMoneyButton,
  VerifyPaymentButton,
} from "@/components/finance/FinanceClient";
import { formatCurrencyXAF, formatDateTime } from "@/lib/types";

export default async function StudentFinancePage() {
  const ctx = await requireRole([Role.STUDENT]);
  if (!ctx.studentId) return null;

  const [accounts, payments] = await Promise.all([
    prisma.studentFeeAccount.findMany({
      where: { studentId: ctx.studentId },
      include: { academicYear: true, scholarships: true },
      orderBy: { academicYear: { startDate: "desc" } },
    }),
    prisma.payment.findMany({
      where: { studentId: ctx.studentId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const primaryAccount = accounts[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tuition, Fees & Payments"
        description="View your university fee balance, pay securely via MTN Mobile Money or Orange Money, and download official receipts."
        actions={
          primaryAccount && primaryAccount.balance > 0 ? (
            <PayWithMobileMoneyButton
              feeAccountId={primaryAccount.id}
              maxBalance={primaryAccount.balance}
            />
          ) : undefined
        }
      />

      {primaryAccount && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase text-muted-foreground">Total Billed</CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold">
              {formatCurrencyXAF(primaryAccount.totalBilled)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase text-muted-foreground">Scholarships</CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold text-emerald-600">
              {formatCurrencyXAF(primaryAccount.totalDiscount)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase text-muted-foreground">Total Paid</CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold">
              {formatCurrencyXAF(primaryAccount.totalPaid)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase text-muted-foreground">Remaining Balance</CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold text-amber-600">
              {formatCurrencyXAF(primaryAccount.balance)}
            </CardContent>
          </Card>
        </div>
      )}

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Receipt / Ref</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="text-xs text-muted-foreground">
                {formatDateTime(p.createdAt)}
              </TableCell>
              <TableCell>
                {p.method === "MTN_MOMO" ? "MTN MoMo" : "Orange Money"} ({p.phoneNumber})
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
              <TableCell className="text-right">
                {p.status === PaymentStatus.SUCCESS ? (
                  <Button asChild size="sm" variant="outline">
                    <a href={`/api/pdf/receipt/${p.id}`}>
                      <Download className="h-3.5 w-3.5" />
                      PDF Receipt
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
