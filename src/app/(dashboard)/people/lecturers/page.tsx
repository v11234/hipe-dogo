import Link from "next/link";
import { Eye } from "lucide-react";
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
  CreateLecturerButton,
  EditLecturerButton,
  DeleteLecturerBtn,
} from "@/components/people/PeopleForms";

export default async function LecturersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole([Role.ADMIN]);
  const sp = await searchParams;
  const q = (sp.q || "").trim();

  const [lecturers, departments] = await Promise.all([
    prisma.lecturer.findMany({
      where: q
        ? {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { staffId: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { specialization: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        user: true,
        department: true,
        _count: { select: { allocations: true } },
      },
      orderBy: { lastName: "asc" },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="University Lecturers"
        description="Click any lecturer to view their full profile, assigned courses, and lecture timetable, or edit inline."
        actions={<CreateLecturerButton departments={departments} />}
      />

      <SearchInput placeholder="Search by name, Staff ID, email, or specialization..." />

      <DataTable>
        <TableHeader>
          <TableRow>
            <TableHead>Staff ID</TableHead>
            <TableHead>Lecturer</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Specialization</TableHead>
            <TableHead>Allocated Courses</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lecturers.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="font-mono text-xs font-semibold">
                <Link
                  href={`/people/lecturers/${l.id}`}
                  className="text-primary hover:underline"
                >
                  {l.staffId}
                </Link>
              </TableCell>
              <TableCell>
                <Link
                  href={`/people/lecturers/${l.id}`}
                  className="font-medium text-foreground hover:text-primary hover:underline"
                >
                  {l.title} {l.firstName} {l.lastName}
                </Link>
                <p className="text-xs text-muted-foreground">{l.email}</p>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{l.department.code}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {l.specialization ?? "—"}
              </TableCell>
              <TableCell>{l._count.allocations}</TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <Button asChild size="sm" variant="ghost" title="View Full Profile">
                    <Link href={`/people/lecturers/${l.id}`}>
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Link>
                  </Button>
                  <EditLecturerButton
                    lecturer={{ ...l, username: l.user.username }}
                    departments={departments}
                  />
                  <DeleteLecturerBtn id={l.id} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
