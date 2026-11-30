import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CreateAssignmentButton,
  SubmitAssignmentButton,
  GradeSubmissionInline,
} from "@/components/operations/OperationsClient";
import { formatDate } from "@/lib/types";

export default async function AssignmentsPage() {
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

  const [assignments, allocations] = await Promise.all([
    prisma.assignment.findMany({
      where,
      include: {
        courseAllocation: { include: { course: true, semester: true } },
        submissions: {
          where: ctx.role === Role.STUDENT && ctx.studentId ? { studentId: ctx.studentId } : undefined,
          include: { student: true },
        },
      },
      orderBy: { dueDate: "asc" },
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
        title="Assignments & Submissions"
        description="Manage course assignments, student submissions, grading, and feedback."
        actions={
          (ctx.role === Role.LECTURER || ctx.role === Role.ADMIN) &&
          allocations.length > 0 ? (
            <CreateAssignmentButton
              allocations={allocations.map((a) => ({
                id: a.id,
                label: `${a.course.code} — ${a.semester.name}`,
              }))}
            />
          ) : undefined
        }
      />

      {assignments.length === 0 ? (
        <EmptyState title="No assignments yet" description="Assignments for your courses will appear here." />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const mySub =
              ctx.role === Role.STUDENT ? a.submissions[0] : undefined;

            return (
              <Card key={a.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{a.courseAllocation.course.code}</Badge>
                      <CardTitle>{a.title}</CardTitle>
                    </div>
                    <CardDescription className="mt-1">
                      Due {formatDate(a.dueDate)} &middot; Max Score: {a.maxScore}
                      {a.description ? ` · ${a.description}` : ""}
                    </CardDescription>
                  </div>
                  {ctx.role === Role.STUDENT && (
                    <div>
                      {mySub ? (
                        <Badge variant={mySub.score != null ? "success" : "info"}>
                          {mySub.score != null
                            ? `Graded: ${mySub.score}/${a.maxScore}`
                            : "Submitted"}
                        </Badge>
                      ) : (
                        <SubmitAssignmentButton assignmentId={a.id} />
                      )}
                    </div>
                  )}
                </CardHeader>

                {ctx.role === Role.STUDENT && mySub?.feedback && (
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      <strong>Lecturer Feedback:</strong> {mySub.feedback}
                    </p>
                  </CardContent>
                )}

                {(ctx.role === Role.LECTURER || ctx.role === Role.ADMIN) && (
                  <CardContent className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-muted-foreground">
                      Submissions ({a.submissions.length})
                    </p>
                    {a.submissions.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No student submissions yet.</p>
                    ) : (
                      a.submissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5"
                        >
                          <div>
                            <p className="text-sm font-medium">
                              {sub.student.firstName} {sub.student.lastName}{" "}
                              <span className="font-mono text-xs text-muted-foreground">
                                ({sub.student.matricule})
                              </span>
                            </p>
                            {sub.fileUrl && (
                              <a
                                href={sub.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-primary hover:underline"
                              >
                                View submitted file
                              </a>
                            )}
                          </div>
                          <GradeSubmissionInline
                            submissionId={sub.id}
                            maxScore={a.maxScore}
                            initialScore={sub.score}
                            initialFeedback={sub.feedback}
                          />
                        </div>
                      ))
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
