import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface SearchResultItem {
  type: "Student" | "Lecturer" | "Course" | "Programme" | "Department";
  title: string;
  subtitle: string;
  href: string;
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth();
    const q = (req.nextUrl.searchParams.get("q") || "").trim();
    if (q.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const results: SearchResultItem[] = [];

    if (ctx.role === Role.ADMIN) {
      const [students, lecturers, courses, programmes] = await Promise.all([
        prisma.student.findMany({
          where: {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { matricule: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          },
          take: 5,
          include: { programme: true },
        }),
        prisma.lecturer.findMany({
          where: {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { staffId: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          },
          take: 5,
          include: { department: true },
        }),
        prisma.course.findMany({
          where: {
            OR: [
              { code: { contains: q, mode: "insensitive" } },
              { title: { contains: q, mode: "insensitive" } },
            ],
          },
          take: 5,
          include: { level: true },
        }),
        prisma.programme.findMany({
          where: {
            OR: [
              { code: { contains: q, mode: "insensitive" } },
              { name: { contains: q, mode: "insensitive" } },
            ],
          },
          take: 4,
          include: { department: true },
        }),
      ]);

      for (const s of students) {
        results.push({
          type: "Student",
          title: `${s.firstName} ${s.lastName}`,
          subtitle: `${s.matricule} · ${s.programme.name}`,
          href: `/people/students/${s.id}`,
        });
      }
      for (const l of lecturers) {
        results.push({
          type: "Lecturer",
          title: `${l.title ?? ""} ${l.firstName} ${l.lastName}`.trim(),
          subtitle: `${l.staffId} · ${l.department.name}`,
          href: `/people/lecturers/${l.id}`,
        });
      }
      for (const c of courses) {
        results.push({
          type: "Course",
          title: `${c.code} — ${c.title}`,
          subtitle: `${c.level.name} · ${c.creditUnits} credits`,
          href: `/courses?q=${encodeURIComponent(c.code)}`,
        });
      }
      for (const p of programmes) {
        results.push({
          type: "Programme",
          title: p.name,
          subtitle: `${p.code} · ${p.department.name}`,
          href: `/academics/programmes`,
        });
      }
    } else if (ctx.role === Role.LECTURER && ctx.lecturerId) {
      const courses = await prisma.course.findMany({
        where: {
          allocations: { some: { lecturerId: ctx.lecturerId } },
          OR: [
            { code: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 6,
        include: { level: true },
      });
      for (const c of courses) {
        results.push({
          type: "Course",
          title: `${c.code} — ${c.title}`,
          subtitle: `${c.level.name} · ${c.creditUnits} credits`,
          href: `/courses?q=${encodeURIComponent(c.code)}`,
        });
      }
    } else if (ctx.role === Role.STUDENT) {
      const courses = await prisma.course.findMany({
        where: {
          isActive: true,
          OR: [
            { code: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 6,
        include: { level: true },
      });
      for (const c of courses) {
        results.push({
          type: "Course",
          title: `${c.code} — ${c.title}`,
          subtitle: `${c.level.name} · ${c.creditUnits} credits`,
          href: `/courses?q=${encodeURIComponent(c.code)}`,
        });
      }
    }

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] }, { status: 401 });
  }
}
