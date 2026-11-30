import Link from "next/link";
import {
  Users,
  GraduationCap,
  Building2,
  Network,
  BookOpen,
  Wallet,
  AlertCircle,
  ClipboardList,
} from "lucide-react";
import { PaymentMethod, PaymentStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminAnalyticsCharts } from "@/components/charts/AdminAnalyticsCharts";
import { formatCurrencyXAF, formatDate } from "@/lib/types";

export default async function AdminDashboardPage() {
  await requireRole([Role.ADMIN]);

  const [
    totalStudents,
    totalLecturers,
    totalRegistrations,
    outstandingAgg,
    facultiesWithCounts,
    levelsWithCounts,
    verifiedPayments,
    gradeGroups,
    recentAdmissions,
    recentPayments,
    recentAudits,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.lecturer.count(),
    prisma.courseRegistration.count(),
    prisma.studentFeeAccount.aggregate({
      _sum: { balance: true },
    }),
    prisma.faculty.findMany({
      select: {
        code: true,
        departments: {
          select: {
            id: true,
            programmes: {
              select: { _count: { select: { students: true } } },
            },
          },
        },
      },
    }),
    prisma.academicLevel.findMany({
      select: { name: true, _count: { select: { students: true } } },
      orderBy: { order: "asc" },
    }),
    prisma.payment.findMany({
      where: { status: PaymentStatus.SUCCESS },
      select: { amount: true, method: true, createdAt: true },
    }),
    prisma.courseResult.groupBy({
      by: ["letterGrade"],
      where: { status: ResultStatus.PUBLISHED },
      _count: { _all: true },
    }),
    prisma.admission.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { programme: { select: { name: true } } },
    }),
    prisma.payment.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { student: { select: { firstName: true, lastName: true } } },
    }),
    prisma.auditLog.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { username: true } } },
    }),
  ]);

  const totalFaculties = facultiesWithCounts.length;
  const totalDepartments = facultiesWithCounts.reduce(
    (s, f) => s + f.departments.length,
    0
  );
  const totalProgrammes = facultiesWithCounts.reduce(
    (s, f) => s + f.departments.reduce((ds, d) => ds + d.programmes.length, 0),
    0
  );

  let totalRevenue = 0;
  let momoTotal = 0;
  let omTotal = 0;
  for (const p of verifiedPayments) {
    totalRevenue += p.amount;
    if (p.method === PaymentMethod.MTN_MOMO) momoTotal += p.amount;
    else if (p.method === PaymentMethod.ORANGE_MONEY) omTotal += p.amount;
  }

  const studentsByFaculty = facultiesWithCounts.map((f) => ({
    name: f.code,
    count: f.departments.reduce(
      (ds, d) => ds + d.programmes.reduce((ps, p) => ps + p._count.students, 0),
      0
    ),
  }));

  const studentsByLevel = levelsWithCounts.map((l) => ({
    level: l.name,
    count: l._count.students,
  }));

  const paymentsByMethod = [
    { name: "MTN MoMo", amount: momoTotal },
    { name: "Orange Money", amount: omTotal },
  ];

  // Aggregate last 6 months verified revenue
  const now = new Date();
  const monthBuckets: { key: string; month: string; amount: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
    monthBuckets.push({ key, month: label, amount: 0 });
  }
  for (const p of verifiedPayments) {
    const key = `${p.createdAt.getFullYear()}-${String(p.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthBuckets.find((b) => b.key === key);
    if (bucket) bucket.amount += p.amount;
  }

  // Aggregate grade distribution
  const gradeOrder = ["A", "B+", "B", "C+", "C", "F"];
  const gradeCounts = new Map<string, number>(gradeOrder.map((g) => [g, 0]));
  for (const g of gradeGroups) {
    gradeCounts.set(g.letterGrade, g._count._all);
  }
  const gradeDistribution = Array.from(gradeCounts.entries()).map(
    ([grade, count]) => ({ grade, count })
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="University Administration Dashboard"
        description="Real-time statistical overview of academic operations, admissions, results, and university finances."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/reports">Full Statistical Reports</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/people/admissions">Manage Admissions</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/results/approvals">Results Approval Queue</Link>
            </Button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Students"
          value={totalStudents}
          icon={<Users className="h-5 w-5" />}
          accentClass="bg-blue-500/15 text-blue-600 dark:text-blue-400"
        />
        <StatCard
          title="Total Lecturers"
          value={totalLecturers}
          icon={<GraduationCap className="h-5 w-5" />}
          accentClass="bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
        />
        <StatCard
          title="Verified Revenue"
          value={formatCurrencyXAF(totalRevenue)}
          subtitle="MTN MoMo & Orange Money"
          icon={<Wallet className="h-5 w-5" />}
          accentClass="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          title="Outstanding Fees"
          value={formatCurrencyXAF(outstandingAgg._sum.balance ?? 0)}
          subtitle="Across active student accounts"
          icon={<AlertCircle className="h-5 w-5" />}
          accentClass="bg-amber-500/15 text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Secondary Academic KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Faculties"
          value={totalFaculties}
          icon={<Building2 className="h-4 w-4" />}
        />
        <StatCard
          title="Departments"
          value={totalDepartments}
          icon={<Network className="h-4 w-4" />}
        />
        <StatCard
          title="Programmes"
          value={totalProgrammes}
          icon={<BookOpen className="h-4 w-4" />}
        />
        <StatCard
          title="Course Registrations"
          value={totalRegistrations}
          icon={<ClipboardList className="h-4 w-4" />}
        />
      </div>

      {/* Statistical Analysis Charts */}
      <AdminAnalyticsCharts
        studentsByFaculty={studentsByFaculty}
        paymentsByMethod={paymentsByMethod}
        monthlyRevenue={monthBuckets.map(({ month, amount }) => ({ month, amount }))}
        gradeDistribution={gradeDistribution}
        studentsByLevel={studentsByLevel}
      />

      {/* Activity Feeds */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Admissions</CardTitle>
            <Link href="/people/admissions" className="text-xs text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentAdmissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No admissions yet.</p>
            ) : (
              recentAdmissions.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between border-b pb-2.5 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {a.firstName} {a.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.programme.name} &middot; {a.applicationNo}
                    </p>
                  </div>
                  <Badge
                    variant={
                      a.status === "APPROVED"
                        ? "success"
                        : a.status === "REJECTED"
                          ? "destructive"
                          : "warning"
                    }
                  >
                    {a.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Payments</CardTitle>
            <Link href="/finance/payments" className="text-xs text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments recorded.</p>
            ) : (
              recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border-b pb-2.5 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {p.student.firstName} {p.student.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrencyXAF(p.amount)} &middot;{" "}
                      {p.method === "MTN_MOMO" ? "MTN MoMo" : "Orange Money"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      p.status === "SUCCESS"
                        ? "success"
                        : p.status === "PENDING"
                          ? "warning"
                          : "destructive"
                    }
                  >
                    {p.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent System Activity</CardTitle>
            <Link href="/audit-logs" className="text-xs text-primary hover:underline">
              Audit Logs
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentAudits.length === 0 ? (
              <p className="text-sm text-muted-foreground">No audit entries yet.</p>
            ) : (
              recentAudits.map((log) => (
                <div
                  key={log.id}
                  className="border-b pb-2 last:border-0 last:pb-0"
                >
                  <p className="text-xs font-semibold text-foreground">
                    {log.action.replace(/_/g, " ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {log.entityType} &middot; {log.actor?.username ?? "System"} &middot;{" "}
                    {formatDate(log.createdAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
