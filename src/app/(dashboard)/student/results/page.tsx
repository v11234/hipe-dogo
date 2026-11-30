import { Download } from "lucide-react";
import { ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateCgpa } from "@/lib/grading";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function StudentResultsPage() {
  const ctx = await requireRole([Role.STUDENT]);
  if (!ctx.studentId) return null;

  const published = await prisma.courseResult.findMany({
    where: {
      status: ResultStatus.PUBLISHED,
      registration: { studentId: ctx.studentId },
    },
    include: {
      registration: {
        include: {
          course: true,
          semester: { include: { academicYear: true } },
        },
      },
    },
    orderBy: { publishedAt: "desc" },
  });

  const cgpa = calculateCgpa(
    published.map((r) => ({
      courseId: r.registration.courseId,
      creditUnits: r.registration.course.creditUnits,
      gradePoint: r.gradePoint,
      totalScore: r.totalScore,
      isPassed: r.isPassed,
    }))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Academic Results & GPA"
        description="Official published semester results, cumulative GPA (CGPA), and downloadable transcript."
        actions={
          <Button asChild size="sm">
            <a href={`/api/pdf/transcript/${ctx.studentId}`}>
              <Download className="h-4 w-4" />
              Download Official Transcript PDF
            </a>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Cumulative GPA</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{cgpa.cgpa.toFixed(2)} / 4.00</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Credits Earned</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {cgpa.creditsEarned} / {cgpa.creditsAttempted}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground">Active Carryovers</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{cgpa.failedCourseIds.length}</CardContent>
        </Card>
      </div>

      {published.length === 0 ? (
        <EmptyState
          title="No published results yet"
          description="Your grades will appear here once approved and published by the University Administration."
        />
      ) : (
        <DataTable>
          <TableHeader>
            <TableRow>
              <TableHead>Semester</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Credits</TableHead>
              <TableHead>CA (/30)</TableHead>
              <TableHead>Exam (/70)</TableHead>
              <TableHead>Total /100</TableHead>
              <TableHead>Grade</TableHead>
              <TableHead>GP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {published.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-xs text-muted-foreground">
                  {r.registration.semester.academicYear.name} &middot;{" "}
                  {r.registration.semester.name}
                </TableCell>
                <TableCell className="font-medium">
                  <Badge variant="secondary" className="mr-2">{r.registration.course.code}</Badge>
                  {r.registration.course.title}
                </TableCell>
                <TableCell>{r.registration.course.creditUnits}</TableCell>
                <TableCell>{r.caScore.toFixed(2)}</TableCell>
                <TableCell>{r.examScore.toFixed(2)}</TableCell>
                <TableCell className="font-semibold">{r.totalScore.toFixed(2)}</TableCell>
                <TableCell>
                  <Badge variant={r.isPassed ? "success" : "destructive"}>
                    {r.letterGrade}
                  </Badge>
                </TableCell>
                <TableCell>{r.gradePoint.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
}
