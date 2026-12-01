import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarClock, FolderOpen, FileText } from "lucide-react";
import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  EditLecturerButton,
  ResetPasswordButton,
} from "@/components/people/PeopleForms";
import { formatDate } from "@/lib/types";

export default async function LecturerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole([Role.ADMIN]);
  const { id } = await params;

  const [lecturer, departments] = await Promise.all([
    prisma.lecturer.findUnique({
      where: { id },
      include: {
        user: true,
        department: { include: { faculty: true } },
        allocations: {
          include: {
            course: { include: { level: true } },
            semester: { include: { academicYear: true } },
            timetables: true,
            _count: {
              select: {
                materials: true,
                assignments: true,
                attendanceSessions: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!lecturer) notFound();

  const totalMaterials = lecturer.allocations.reduce(
    (s, a) => s + a._count.materials,
    0
  );
  const totalAssignments = lecturer.allocations.reduce(
    (s, a) => s + a._count.assignments,
    0
  );
  const timetableSlots = lecturer.allocations.flatMap((a) =>
    a.timetables.map((t) => ({
      ...t,
      courseCode: a.course.code,
      courseTitle: a.course.title,
    }))
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/people/lecturers">
            <ArrowLeft className="h-4 w-4" />
            Back to Lecturers
          </Link>
        </Button>
      </div>

      <PageHeader
        title={`${lecturer.title ?? ""} ${lecturer.firstName} ${lecturer.lastName}`.trim()}
        description={`${lecturer.staffId} · ${lecturer.department.name} · ${lecturer.department.faculty.name}`}
        actions={
          <>
            <EditLecturerButton
              lecturer={{ ...lecturer, username: lecturer.user.username }}
              departments={departments}
              label="Edit Lecturer"
            />
            <ResetPasswordButton
              userId={lecturer.userId}
              userName={`${lecturer.firstName} ${lecturer.lastName}`}
            />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Courses"
          value={lecturer.allocations.length}
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          title="Weekly Lecture Slots"
          value={timetableSlots.length}
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <StatCard
          title="Learning Materials"
          value={totalMaterials}
          icon={<FolderOpen className="h-5 w-5" />}
        />
        <StatCard
          title="Assignments Created"
          value={totalAssignments}
          icon={<FileText className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Staff &amp; Contact Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Staff ID</span>
            <span className="font-mono font-semibold">{lecturer.staffId}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Email</span>
            <span>{lecturer.email}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Username</span>
            <span className="font-mono text-xs">{lecturer.user.username}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Phone</span>
            <span>{lecturer.phone ?? "—"}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Department</span>
            <span>{lecturer.department.name}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Faculty</span>
            <span>{lecturer.department.faculty.name}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Specialization</span>
            <span>{lecturer.specialization ?? "—"}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-muted-foreground">Hire Date / Sex</span>
            <span>
              {formatDate(lecturer.hireDate)} &middot; {lecturer.sex}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Assigned Courses */}
      <Card>
        <CardHeader>
          <CardTitle>Assigned University Courses</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Materials / Assignments</TableHead>
                <TableHead className="text-right">Quick Links</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lecturer.allocations.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">
                    <Badge variant="secondary" className="mr-2">{a.course.code}</Badge>
                    {a.course.title}
                  </TableCell>
                  <TableCell>{a.course.level.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {a.semester.academicYear.name} &middot; {a.semester.name}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {a._count.materials} materials &middot; {a._count.assignments} assignments &middot;{" "}
                    {a._count.attendanceSessions} attendance sessions
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/attendance?allocationId=${a.id}`}>Attendance</Link>
                      </Button>
                      <Button asChild size="sm">
                        <Link href={`/results/entry?allocationId=${a.id}`}>Marks</Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        </CardContent>
      </Card>

      {/* Weekly Timetable */}
      {timetableSlots.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Lecture Timetable</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {timetableSlots.map((t) => (
              <div key={t.id} className="rounded-lg border p-3 text-sm">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{t.courseCode}</Badge>
                  <span className="text-xs font-semibold text-primary">{t.dayOfWeek}</span>
                </div>
                <p className="mt-1.5 font-medium">{t.courseTitle}</p>
                <p className="text-xs text-muted-foreground">
                  {t.startTime} – {t.endTime} &middot; {t.venue}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
