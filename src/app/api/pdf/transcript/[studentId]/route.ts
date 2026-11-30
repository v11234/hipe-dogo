import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ResultStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { assertStudentSelfOrAdmin, requireAuth } from "@/lib/auth";
import { calculateCgpa, calculateSemesterGpa } from "@/lib/grading";
import {
  generateTranscriptPdf,
  TranscriptPdfData,
} from "@/lib/pdf/transcriptPdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await params;
    const ctx = await requireAuth();
    assertStudentSelfOrAdmin(ctx, studentId);

    const [student, uniSetting] = await Promise.all([
      prisma.student.findUnique({
        where: { id: studentId },
        include: {
          currentLevel: true,
          programme: { include: { department: { include: { faculty: true } } } },
          registrations: {
            include: {
              course: true,
              semester: { include: { academicYear: true } },
              result: true,
            },
            orderBy: { registeredAt: "asc" },
          },
        },
      }),
      prisma.systemSetting.findUnique({ where: { key: "university_profile" } }),
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const published = student.registrations.filter(
      (r) => r.result?.status === ResultStatus.PUBLISHED
    );

    const semMap = new Map<string, { name: string; rows: typeof published }>();
    for (const r of published) {
      const label = `${r.semester.academicYear.name} — ${r.semester.name}`;
      if (!semMap.has(r.semesterId)) {
        semMap.set(r.semesterId, { name: label, rows: [] });
      }
      semMap.get(r.semesterId)!.rows.push(r);
    }

    const semesters = Array.from(semMap.values()).map((s) => {
      const semGpa = calculateSemesterGpa(
        s.rows.map((r) => ({
          courseId: r.courseId,
          creditUnits: r.course.creditUnits,
          gradePoint: r.result!.gradePoint,
          totalScore: r.result!.totalScore,
          isPassed: r.result!.isPassed,
        }))
      );
      return {
        name: s.name,
        semesterGpa: semGpa.semesterGpa,
        courses: s.rows.map((r) => ({
          code: r.course.code,
          title: r.course.title,
          creditUnits: r.course.creditUnits,
          totalScore: r.result!.totalScore,
          letterGrade: r.result!.letterGrade,
          gradePoint: r.result!.gradePoint,
          isCarryover: r.isCarryover,
        })),
      };
    });

    const cgpaCalc = calculateCgpa(
      published.map((r) => ({
        courseId: r.courseId,
        creditUnits: r.course.creditUnits,
        gradePoint: r.result!.gradePoint,
        totalScore: r.result!.totalScore,
        isPassed: r.result!.isPassed,
      }))
    );

    const verificationCode = `TR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    await prisma.transcriptRequest.create({
      data: {
        studentId: student.id,
        verificationCode,
        generatedById: ctx.userId,
      },
    });

    const uniName =
      (uniSetting?.value as { name?: string } | null)?.name ??
      "HIPE — The Career Builder";

    const data: TranscriptPdfData = {
      universityName: uniName,
      studentName: `${student.firstName} ${student.lastName}`,
      matricule: student.matricule,
      programme: student.programme.name,
      department: student.programme.department.name,
      faculty: student.programme.department.faculty.name,
      level: student.currentLevel.name,
      cgpa: cgpaCalc.cgpa,
      totalCreditsEarned: cgpaCalc.creditsEarned,
      verificationCode,
      generatedAt: new Date().toISOString().slice(0, 10),
      semesters,
    };

    const pdfBytes = await generateTranscriptPdf(data);

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Transcript_${student.matricule}.pdf"`,
        "Content-Length": String(pdfBytes.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[PDF Transcript Error]", err);
    const status =
      err && typeof err === "object" && "statusCode" in err
        ? Number((err as { statusCode: number }).statusCode)
        : 500;
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate transcript",
      },
      { status }
    );
  }
}
