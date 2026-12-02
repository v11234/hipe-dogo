import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/SearchInput";
import { CreateCourseButton, DeleteCourseBtn } from "@/components/courses/CourseForms";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requireAuth();
  const sp = await searchParams;
  const q = (sp.q || "").trim();

  const whereClause = {
    ...(ctx.role === Role.LECTURER && ctx.lecturerId
      ? { allocations: { some: { lecturerId: ctx.lecturerId } } }
      : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q, mode: "insensitive" as const } },
            { title: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [courses, departments, programmes, levels] = await Promise.all([
    prisma.course.findMany({
      where: whereClause,
      include: {
        department: true,
        level: true,
        prerequisites: { include: { prerequisite: true } },
      },
      orderBy: { code: "asc" },
    }),
    ctx.role === Role.ADMIN ? prisma.department.findMany({ orderBy: { name: "asc" } }) : [],
    ctx.role === Role.ADMIN ? prisma.programme.findMany({ orderBy: { name: "asc" } }) : [],
    ctx.role === Role.ADMIN ? prisma.academicLevel.findMany({ orderBy: { order: "asc" } }) : [],
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={ctx.role === Role.LECTURER ? "My Assigned Courses" : "University Course Catalogue"}
        description="Browse university courses, credit units, levels, and prerequisites."
        actions={
          ctx.role === Role.ADMIN ? (
            <CreateCourseButton
              departments={departments}
              programmes={programmes}
              levels={levels}
              existingCourses={courses.map((c) => ({ id: c.id, code: c.code, title: c.title }))}
            />
          ) : undefined
        }
      />

      <SearchInput placeholder="Search courses by code or title..." />

      {courses.length === 0 ? (
        <EmptyState title="No courses available" description="No courses match your scope yet." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Dept / Level</TableHead>
              <TableHead>Credits</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Prerequisites</TableHead>
              {ctx.role === Role.ADMIN && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((c) => (
              <TableRow key={c.id}>
                <TableCell><Badge variant="secondary">{c.code}</Badge></TableCell>
                <TableCell className="font-medium">{c.title}</TableCell>
                <TableCell className="text-muted-foreground">
                  {c.department.code} &middot; {c.level.name}
                </TableCell>
                <TableCell>{c.creditUnits}</TableCell>
                <TableCell>
                  <Badge variant={c.courseType === "COMPULSORY" ? "default" : "outline"}>
                    {c.courseType}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {c.prerequisites.length === 0
                    ? "None"
                    : c.prerequisites.map((p) => p.prerequisite.code).join(", ")}
                </TableCell>
                {ctx.role === Role.ADMIN && (
                  <TableCell className="text-right">
                    <DeleteCourseBtn id={c.id} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
