import { Download } from "lucide-react";
import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  UploadMaterialButton,
  DeleteMaterialBtn,
} from "@/components/operations/OperationsClient";
import { formatDate } from "@/lib/types";

export default async function LearningMaterialsPage() {
  const ctx = await requireAuth();

  let where: object = {};
  if (ctx.role === Role.LECTURER && ctx.lecturerId) {
    where = { courseAllocation: { lecturerId: ctx.lecturerId } };
  } else if (ctx.role === Role.STUDENT && ctx.studentId) {
    const regs = await prisma.courseRegistration.findMany({
      where: { studentId: ctx.studentId, status: "REGISTERED" },
      select: { courseId: true, semesterId: true },
    });
    where = regs.length > 0 ? { courseAllocation: { OR: regs } } : { id: "__none__" };
  }

  const [materials, allocations] = await Promise.all([
    prisma.learningMaterial.findMany({
      where,
      include: { courseAllocation: { include: { course: true, semester: true } } },
      orderBy: { createdAt: "desc" },
    }),
    ctx.role === Role.LECTURER && ctx.lecturerId
      ? prisma.courseAllocation.findMany({
          where: { lecturerId: ctx.lecturerId },
          include: { course: true, semester: true },
        })
      : ctx.role === Role.ADMIN
        ? prisma.courseAllocation.findMany({ include: { course: true, semester: true } })
        : [],
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Materials"
        description="Lecture notes, slides, and reference documents for university courses."
        actions={
          (ctx.role === Role.LECTURER || ctx.role === Role.ADMIN) &&
          allocations.length > 0 ? (
            <UploadMaterialButton
              allocations={allocations.map((a) => ({
                id: a.id,
                label: `${a.course.code} — ${a.semester.name}`,
              }))}
            />
          ) : undefined
        }
      />

      {materials.length === 0 ? (
        <EmptyState title="No learning materials yet" description="Uploaded lecture notes and slides will appear here." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Course</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Uploaded</TableHead>
              <TableHead className="text-right">Download</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {materials.map((m) => (
              <TableRow key={m.id}>
                <TableCell><Badge variant="secondary">{m.courseAllocation.course.code}</Badge></TableCell>
                <TableCell>
                  <p className="font-medium">{m.title}</p>
                  {m.description && (
                    <p className="text-xs text-muted-foreground">{m.description}</p>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDate(m.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button asChild size="sm" variant="outline">
                      <a href={m.fileUrl} target="_blank" rel="noopener noreferrer">
                        <Download className="h-3.5 w-3.5" />
                        Open
                      </a>
                    </Button>
                    {(ctx.role === Role.LECTURER || ctx.role === Role.ADMIN) && (
                      <DeleteMaterialBtn id={m.id} />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
