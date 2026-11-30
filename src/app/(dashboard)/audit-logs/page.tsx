import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/types";

export default async function AuditLogsPage() {
  await requireRole([Role.ADMIN]);

  const logs = await prisma.auditLog.findMany({
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Audit Logs"
        description="Immutable activity trail of sensitive administrative, academic, and financial actions."
      />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Actor</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="text-xs text-muted-foreground">
                {formatDateTime(l.createdAt)}
              </TableCell>
              <TableCell className="font-medium">{l.actor?.username ?? "System"}</TableCell>
              <TableCell><Badge variant="secondary">{l.action}</Badge></TableCell>
              <TableCell className="text-xs">{l.entityType}</TableCell>
              <TableCell className="max-w-xs truncate font-mono text-xs text-muted-foreground">
                {l.metadata ? JSON.stringify(l.metadata) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
