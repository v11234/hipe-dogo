import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function GradingPoliciesPage() {
  await requireRole([Role.ADMIN]);

  const policies = await prisma.gradingPolicy.findMany({
    include: { boundaries: { orderBy: { minScore: "desc" } } },
    orderBy: { isDefault: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="University Grading Policies"
        description="Configurable CA/Exam weightings, maximum marks, GPA scale, probation threshold, and grade boundaries."
      />

      {policies.map((p) => (
        <Card key={p.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {p.name}
              {p.isDefault && <Badge variant="success">Active Default</Badge>}
            </CardTitle>
            <CardDescription>
              Max Mark: {p.maxMark} &middot; CA {p.caWeight}% / Exam {p.examWeight}% &middot; Pass Mark:{" "}
              {p.passMark}/{p.maxMark} &middot; GPA Scale: {p.gpaScale.toFixed(1)} &middot; Probation &lt;{" "}
              {p.probationGpaThreshold.toFixed(2)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable>
              <TableHeader>
                <TableRow>
                  <TableHead>Grade</TableHead>
                  <TableHead>Score Range</TableHead>
                  <TableHead>Grade Point</TableHead>
                  <TableHead>Remark</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.boundaries.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-bold">{b.letter}</TableCell>
                    <TableCell>
                      {b.minScore} – {b.maxScore}
                    </TableCell>
                    <TableCell>{b.gradePoint.toFixed(2)}</TableCell>
                    <TableCell className="text-muted-foreground">{b.remark}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </DataTable>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
