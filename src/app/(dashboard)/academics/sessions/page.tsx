import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreateAcademicYearButton, CreateSemesterButton } from "@/components/academics/AcademicForms";
import { formatDate } from "@/lib/types";

export default async function SessionsPage() {
  await requireRole([Role.ADMIN]);

  const years = await prisma.academicYear.findMany({
    include: { semesters: { orderBy: { startDate: "asc" } } },
    orderBy: { startDate: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Years & Semesters"
        description="Manage academic sessions, active semester, credit limits, and course registration windows."
        actions={
          <>
            <CreateAcademicYearButton />
            {years.length > 0 && <CreateSemesterButton years={years} />}
          </>
        }
      />

      <div className="space-y-4">
        {years.map((y) => (
          <Card key={y.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {y.name}
                  {y.isCurrent && <Badge variant="success">Active Year</Badge>}
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(y.startDate)} – {formatDate(y.endDate)}
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {y.semesters.length === 0 ? (
                <p className="text-sm text-muted-foreground">No semesters configured for this year.</p>
              ) : (
                y.semesters.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{s.name}</span>
                        <Badge variant="outline">{s.type}</Badge>
                        {s.isCurrent && <Badge variant="success">Current</Badge>}
                        {s.registrationOpen ? (
                          <Badge variant="info">Registration Open</Badge>
                        ) : (
                          <Badge variant="secondary">Registration Closed</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDate(s.startDate)} – {formatDate(s.endDate)} &middot; Credits:{" "}
                        {s.minCredits}–{s.maxCredits}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
