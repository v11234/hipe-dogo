import { NextResponse } from "next/server";
import { PaymentStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { formatCurrencyXAF } from "@/lib/types";
import { generateExecutiveReportPdf } from "@/lib/pdf/reportPdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireRole([Role.ADMIN]);

    const [programmes, publishedResults, feeAccounts, verifiedPayments, uniSetting] =
      await Promise.all([
        prisma.programme.findMany({
          include: {
            department: { include: { faculty: true } },
            _count: { select: { students: true, courses: true } },
          },
          orderBy: { name: "asc" },
        }),
        prisma.courseResult.findMany({
          where: { status: ResultStatus.PUBLISHED },
          select: { isPassed: true },
        }),
        prisma.studentFeeAccount.aggregate({
          _sum: { totalBilled: true, balance: true },
        }),
        prisma.payment.aggregate({
          where: { status: PaymentStatus.SUCCESS },
          _count: true,
          _sum: { amount: true },
        }),
        prisma.systemSetting.findUnique({ where: { key: "university_profile" } }),
      ]);

    const totalResults = publishedResults.length;
    const passedResults = publishedResults.filter((r) => r.isPassed).length;
    const passRate =
      totalResults > 0 ? Math.round((passedResults / totalResults) * 100) : 0;

    const uniName =
      (uniSetting?.value as { name?: string } | null)?.name ??
      "HIPE — The Career Builder";

    const pdfBytes = await generateExecutiveReportPdf({
      universityName: uniName,
      generatedAt: new Date().toISOString().slice(0, 10),
      passRate,
      totalBilled: formatCurrencyXAF(feeAccounts._sum.totalBilled ?? 0),
      totalCollected: formatCurrencyXAF(verifiedPayments._sum.amount ?? 0),
      outstandingArrears: formatCurrencyXAF(feeAccounts._sum.balance ?? 0),
      verifiedPaymentsCount: verifiedPayments._count,
      programmes: programmes.map((p) => ({
        name: p.name,
        facultyCode: p.department.faculty.code,
        departmentName: p.department.name,
        studentsCount: p._count.students,
        coursesCount: p._count.courses,
      })),
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="HIPE_Executive_Report_${new Date().toISOString().slice(0, 10)}.pdf"`,
        "Content-Length": String(pdfBytes.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[PDF Report Error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate report PDF" },
      { status: 500 }
    );
  }
}
