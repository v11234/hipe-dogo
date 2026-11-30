import Image from "next/image";
import { Download } from "lucide-react";
import { PaymentStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrencyXAF } from "@/lib/types";

export default async function ReportsPage() {
  await requireRole([Role.ADMIN]);

  const [programmes, publishedResults, feeAccounts, verifiedPayments] =
    await Promise.all([
      prisma.programme.findMany({
        include: {
          department: { include: { faculty: true } },
          _count: { select: { students: true, courses: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.courseResult.findMany({
        where: { status: ResultStatus.PUBLISHED },
      }),
      prisma.studentFeeAccount.aggregate({
        _sum: { totalBilled: true, totalDiscount: true, totalPaid: true, balance: true },
      }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS },
        _count: true,
        _sum: { amount: true },
      }),
    ]);

  const totalResults = publishedResults.length;
  const passedResults = publishedResults.filter((r) => r.isPassed).length;
  const passRate = totalResults > 0 ? Math.round((passedResults / totalResults) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic & Financial Reports"
        description="Executive summaries of university enrollment, examination pass rates, and tuition collection."
        actions={
          <Button asChild size="sm">
            <a href="/api/pdf/report">
              <Download className="h-4 w-4" />
              Download Report PDF
            </a>
          </Button>
        }
      />

      <div className="flex items-center gap-4 rounded-xl border bg-card p-4">
        <div className="overflow-hidden rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-border">
          <Image
            src="/hipe-logo.jpg"
            alt="HIPE — The Career Builder"
            width={130}
            height={40}
            className="h-9 w-auto object-contain"
          />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">
            HIPE — The Career Builder
          </p>
          <p className="text-xs text-muted-foreground">
            Official Institutional Academic &amp; Financial Summary
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Overall Pass Rate</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{passRate}%</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Total Billed</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">
            {formatCurrencyXAF(feeAccounts._sum.totalBilled ?? 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">
              Verified Collections ({verifiedPayments._count})
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold text-emerald-600">
            {formatCurrencyXAF(verifiedPayments._sum.amount ?? 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Outstanding Arrears</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold text-amber-600">
            {formatCurrencyXAF(feeAccounts._sum.balance ?? 0)}
          </CardContent>
        </Card>
      </div>

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Programme</TableHead>
            <TableHead>Faculty / Dept</TableHead>
            <TableHead>Enrolled Students</TableHead>
            <TableHead>Courses</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {programmes.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium">{p.name}</TableCell>
              <TableCell className="text-muted-foreground">
                {p.department.faculty.code} &middot; {p.department.name}
              </TableCell>
              <TableCell>{p._count.students}</TableCell>
              <TableCell>{p._count.courses}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
