import Link from "next/link";
import { Download, Eye } from "lucide-react";
import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import {
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/SearchInput";
import {
  DeleteStudentBtn,
  EditStudentButton,
} from "@/components/people/PeopleForms";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole([Role.ADMIN]);
  const sp = await searchParams;
  const q = (sp.q || "").trim();

  const [students, programmes, levels] = await Promise.all([
    prisma.student.findMany({
      where: q
        ? {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { matricule: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        programme: { include: { department: true } },
        currentLevel: true,
        admissionYear: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.programme.findMany({ orderBy: { name: "asc" } }),
    prisma.academicLevel.findMany({ orderBy: { order: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="University Students"
        description="Click any student to view their complete academic & financial profile, or edit details inline."
        actions={
          <Button asChild size="sm">
            <Link href="/people/admissions">Admit New Student</Link>
          </Button>
        }
      />

      <SearchInput placeholder="Search by name, matricule, or email..." />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Matricule</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>Programme</TableHead>
            <TableHead>Level</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="font-mono text-xs font-semibold">
                <Link
                  href={`/people/students/${s.id}`}
                  className="text-primary hover:underline"
                >
                  {s.matricule}
                </Link>
              </TableCell>
              <TableCell>
                <Link
                  href={`/people/students/${s.id}`}
                  className="font-medium text-foreground hover:text-primary hover:underline"
                >
                  {s.firstName} {s.lastName}
                </Link>
                <p className="text-xs text-muted-foreground">{s.email}</p>
              </TableCell>
              <TableCell>
                {s.programme.name}
                <p className="text-xs text-muted-foreground">
                  {s.programme.department.name}
                </p>
              </TableCell>
              <TableCell>{s.currentLevel.name}</TableCell>
              <TableCell>
                <Badge
                  variant={
                    s.academicStatus === "ACTIVE" ||
                    s.academicStatus === "GRADUATED"
                      ? "success"
                      : s.academicStatus === "PROBATION"
                        ? "warning"
                        : "destructive"
                  }
                >
                  {s.academicStatus}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <Button asChild size="sm" variant="ghost" title="View Full Profile">
                    <Link href={`/people/students/${s.id}`}>
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Link>
                  </Button>
                  <EditStudentButton
                    student={s}
                    programmes={programmes}
                    levels={levels}
                  />
                  <Button asChild size="sm" variant="outline" title="Download Transcript PDF">
                    <a href={`/api/pdf/transcript/${s.id}`}>
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </a>
                  </Button>
                  <DeleteStudentBtn
                    id={s.id}
                    studentName={`${s.firstName} ${s.lastName}`}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
