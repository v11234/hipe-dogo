import Link from "next/link";
import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getMaxCaAndExam } from "@/lib/grading";
import { PageHeader } from "@/components/ui/page-header";
import { MarkEntryTable } from "@/components/results/ResultsClient";

export default async function ResultEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ allocationId?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);

  const [allocations, policy] = await Promise.all([
    prisma.courseAllocation.findMany({
      where: ctx.role === Role.LECTURER && ctx.lecturerId ? { lecturerId: ctx.lecturerId } : {},
      include: { course: true, semester: true },
    }),
    prisma.gradingPolicy.findFirst({ where: { isDefault: true } }),
  ]);

  const selectedId = sp.allocationId || allocations[0]?.id;
  const selected = allocations.find((a) => a.id === selectedId);

  const registrations = selected
    ? await prisma.courseRegistration.findMany({
        where: {
          courseId: selected.courseId,
          semesterId: selected.semesterId,
          status: "REGISTERED",
        },
        include: { student: true, result: true },
        orderBy: { student: { lastName: "asc" } },
      })
    : [];

  const maxMark = policy?.maxMark ?? 100;
  const { maxCa, maxExam } = getMaxCaAndExam({
    maxMark,
    caWeight: policy?.caWeight ?? 30,
    examWeight: policy?.examWeight ?? 70,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enter Continuous Assessment & Exam Marks"
        description={`Active Policy: CA /${maxCa} + Exam /${maxExam} = Total /${maxMark}. Submitted marks lock automatically for Admin approval.`}
      />

      <div className="flex flex-wrap gap-2">
        {allocations.map((a) => (
          <Link
            key={a.id}
            href={`/results/entry?allocationId=${a.id}`}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
              a.id === selectedId
                ? "bg-primary text-primary-foreground"
                : "bg-card hover:bg-accent"
            }`}
          >
            {a.course.code} — {a.semester.name}
          </Link>
        ))}
      </div>

      {selected ? (
        <MarkEntryTable
          courseAllocationId={selected.id}
          maxCa={maxCa}
          maxExam={maxExam}
          maxMark={maxMark}
          isLecturer={ctx.role === Role.LECTURER}
          rows={registrations.map((r) => ({
            registrationId: r.id,
            matricule: r.student.matricule,
            studentName: `${r.student.firstName} ${r.student.lastName}`,
            caScore: r.result?.caScore ?? 0,
            examScore: r.result?.examScore ?? 0,
            status: r.result?.status ?? "DRAFT",
            letterGrade: r.result?.letterGrade,
          }))}
        />
      ) : (
        <p className="text-sm text-muted-foreground">No assigned courses found.</p>
      )}
    </div>
  );
}
