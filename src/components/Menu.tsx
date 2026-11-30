"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Role } from "@prisma/client";
import {
  LayoutDashboard,
  Building2,
  Network,
  GraduationCap,
  Layers,
  CalendarRange,
  BookOpen,
  UserCheck,
  Users,
  UserPlus,
  ShieldCheck,
  ClipboardList,
  CalendarClock,
  FileSpreadsheet,
  CheckSquare,
  FolderOpen,
  FileText,
  Award,
  CheckCircle2,
  TrendingUp,
  Wallet,
  CreditCard,
  Percent,
  Receipt,
  Megaphone,
  Bell,
  BarChart3,
  Settings,
  ScrollText,
  UserCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Admin Dashboard", href: "/admin", icon: LayoutDashboard, roles: [Role.ADMIN] },
      { label: "Lecturer Dashboard", href: "/lecturer", icon: LayoutDashboard, roles: [Role.LECTURER] },
      { label: "Student Dashboard", href: "/student", icon: LayoutDashboard, roles: [Role.STUDENT] },
    ],
  },
  {
    title: "Academic Structure",
    items: [
      { label: "Faculties", href: "/academics/faculties", icon: Building2, roles: [Role.ADMIN] },
      { label: "Departments", href: "/academics/departments", icon: Network, roles: [Role.ADMIN] },
      { label: "Programmes", href: "/academics/programmes", icon: GraduationCap, roles: [Role.ADMIN] },
      { label: "Academic Levels", href: "/academics/levels", icon: Layers, roles: [Role.ADMIN] },
      { label: "Years & Semesters", href: "/academics/sessions", icon: CalendarRange, roles: [Role.ADMIN] },
      { label: "Courses", href: "/courses", icon: BookOpen, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Course Allocations", href: "/courses/allocations", icon: UserCheck, roles: [Role.ADMIN] },
    ],
  },
  {
    title: "People & Admissions",
    items: [
      { label: "Admissions", href: "/people/admissions", icon: UserPlus, roles: [Role.ADMIN] },
      { label: "Students", href: "/people/students", icon: Users, roles: [Role.ADMIN] },
      { label: "Lecturers", href: "/people/lecturers", icon: Users, roles: [Role.ADMIN] },
      { label: "Admin Permissions", href: "/people/admins", icon: ShieldCheck, roles: [Role.ADMIN] },
    ],
  },
  {
    title: "Academic Operations",
    items: [
      { label: "Course Registration", href: "/student/registration", icon: ClipboardList, roles: [Role.STUDENT] },
      { label: "Registrations", href: "/academics/registrations", icon: ClipboardList, roles: [Role.ADMIN] },
      { label: "Class Timetables", href: "/timetables/classes", icon: CalendarClock, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Exam Timetables", href: "/timetables/exams", icon: FileSpreadsheet, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Attendance", href: "/attendance", icon: CheckSquare, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Learning Materials", href: "/materials", icon: FolderOpen, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Assignments", href: "/assignments", icon: FileText, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
    ],
  },
  {
    title: "Exams, Grading & Results",
    items: [
      { label: "Grading Policies", href: "/results/grading-policies", icon: Award, roles: [Role.ADMIN] },
      { label: "Enter Marks", href: "/results/entry", icon: FileSpreadsheet, roles: [Role.LECTURER, Role.ADMIN] },
      { label: "Results Approval", href: "/results/approvals", icon: CheckCircle2, roles: [Role.ADMIN] },
      { label: "Progression", href: "/results/progression", icon: TrendingUp, roles: [Role.ADMIN] },
      { label: "My Results & GPA", href: "/student/results", icon: Award, roles: [Role.STUDENT] },
    ],
  },
  {
    title: "Finance & Payments",
    items: [
      { label: "Fee Structures", href: "/finance/fees", icon: Wallet, roles: [Role.ADMIN] },
      { label: "Student Accounts", href: "/finance/accounts", icon: Receipt, roles: [Role.ADMIN] },
      { label: "Scholarships", href: "/finance/scholarships", icon: Percent, roles: [Role.ADMIN] },
      { label: "Payments Ledger", href: "/finance/payments", icon: CreditCard, roles: [Role.ADMIN] },
      { label: "Tuition & Payments", href: "/student/finance", icon: CreditCard, roles: [Role.STUDENT] },
    ],
  },
  {
    title: "Communication & System",
    items: [
      { label: "Announcements", href: "/announcements", icon: Megaphone, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Notifications", href: "/notifications", icon: Bell, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
      { label: "Reports", href: "/reports", icon: BarChart3, roles: [Role.ADMIN] },
      { label: "Audit Logs", href: "/audit-logs", icon: ScrollText, roles: [Role.ADMIN] },
      { label: "Settings", href: "/settings", icon: Settings, roles: [Role.ADMIN] },
      { label: "My Profile", href: "/profile", icon: UserCircle, roles: [Role.ADMIN, Role.LECTURER, Role.STUDENT] },
    ],
  },
];

export default function Menu({
  role,
  onNavigate,
}: {
  role: Role;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="space-y-5">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) =>
          item.roles.includes(role)
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/admin" &&
                    item.href !== "/lecturer" &&
                    item.href !== "/student" &&
                    pathname.startsWith(item.href + "/"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
