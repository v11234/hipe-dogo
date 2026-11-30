import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreateFeeButton, DeleteFeeBtn } from "@/components/finance/FinanceClient";
import { formatCurrencyXAF } from "@/lib/types";

export default async function FeeStructuresPage() {
  await requireRole([Role.ADMIN]);

  const [fees, years, programmes, levels] = await Promise.all([
    prisma.feeStructure.findMany({
      include: { academicYear: true, programme: true, level: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.academicYear.findMany({ orderBy: { startDate: "desc" } }),
    prisma.programme.findMany({ orderBy: { name: "asc" } }),
    prisma.academicLevel.findMany({ orderBy: { order: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tuition & Fee Structures"
        description="Configure tuition, registration, examination, and auxiliary charges in XAF."
        actions={
          <CreateFeeButton years={years} programmes={programmes} levels={levels} />
        }
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Fee Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Scope</TableHead>
            <TableHead>Session</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fees.map((f) => (
            <TableRow key={f.id}>
              <TableCell className="font-medium">{f.name}</TableCell>
              <TableCell><Badge variant="secondary">{f.feeType}</Badge></TableCell>
              <TableCell className="text-muted-foreground">
                {f.programme?.code ?? "All Programmes"} &middot; {f.level?.name ?? "All Levels"}
              </TableCell>
              <TableCell>{f.academicYear.name}</TableCell>
              <TableCell className="font-semibold">{formatCurrencyXAF(f.amount)}</TableCell>
              <TableCell className="text-right">
                <DeleteFeeBtn id={f.id} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
