import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ResultApprovalButtons } from "@/components/results/ResultsClient";

export default async function ResultApprovalsPage() {
  await requireRole([Role.ADMIN]);

  const results = await prisma.courseResult.findMany({
    include: {
      registration: {
        include: { course: true, semester: { include: { academicYear: true } } },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  // Group by courseId + semesterId
  const groups = new Map<
    string,
    {
      courseId: string;
      semesterId: string;
      courseCode: string;
      courseTitle: string;
      semesterName: string;
      count: number;
      passCount: number;
      status: string;
    }
  >();

  for (const r of results) {
    const key = `${r.registration.courseId}:${r.registration.semesterId}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        courseId: r.registration.courseId,
        semesterId: r.registration.semesterId,
        courseCode: r.registration.course.code,
        courseTitle: r.registration.course.title,
        semesterName: `${r.registration.semester.academicYear.name} · ${r.registration.semester.name}`,
        count: 1,
        passCount: r.isPassed ? 1 : 0,
        status: r.status,
      });
    } else {
      existing.count++;
      if (r.isPassed) existing.passCount++;
    }
  }

  const list = Array.from(groups.values());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results Approval & Publication Queue"
        description="Review lecturer-submitted course results, approve or reject with feedback, and publish to recompute GPA/CGPA."
      />

      {list.length === 0 ? (
        <EmptyState title="No results submitted yet" description="Course results submitted by lecturers will appear here." />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Course</TableHead>
              <TableHead>Semester</TableHead>
              <TableHead>Students / Pass Rate</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((g) => (
              <TableRow key={`${g.courseId}:${g.semesterId}`}>
                <TableCell className="font-medium">
                  <Badge variant="secondary" className="mr-2">{g.courseCode}</Badge>
                  {g.courseTitle}
                </TableCell>
                <TableCell className="text-muted-foreground">{g.semesterName}</TableCell>
                <TableCell>
                  {g.count} students ({Math.round((g.passCount / g.count) * 100)}% pass)
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      g.status === "PUBLISHED"
                        ? "success"
                        : g.status === "APPROVED"
                          ? "info"
                          : g.status === "REJECTED"
                            ? "destructive"
                            : "warning"
                    }
                  >
                    {g.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <ResultApprovalButtons
                    courseId={g.courseId}
                    semesterId={g.semesterId}
                    status={g.status}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
