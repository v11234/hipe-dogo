import Link from "next/link";
import Image from "next/image";
import { UserButton } from "@clerk/nextjs";
import { Bell, Calendar } from "lucide-react";
import prisma from "@/lib/prisma";
import { AuthContext } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MobileNav } from "@/components/MobileNav";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Badge } from "@/components/ui/badge";

export default async function Navbar({ ctx }: { ctx: AuthContext }) {
  let unreadCount = 0;
  let currentSemester: {
    name: string;
    academicYear: { name: string };
  } | null = null;

  try {
    const [count, sem] = await Promise.all([
      prisma.notification.count({
        where: { userId: ctx.userId, isRead: false },
      }),
      prisma.semester.findFirst({
        where: { isCurrent: true },
        select: { name: true, academicYear: { select: { name: true } } },
      }),
    ]);
    unreadCount = count;
    currentSemester = sem;
  } catch (err) {
    console.error("[Navbar] Database momentarily unreachable:", err);
  }

  return (
    <header className="z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-card px-3 sm:gap-4 sm:px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <MobileNav role={ctx.role} />
        <Link
          href={`/${ctx.role.toLowerCase()}`}
          className="overflow-hidden rounded bg-white px-1 py-0.5 ring-1 ring-border lg:hidden"
        >
          <Image
            src="/hipe-logo.jpg"
            alt="HIPE"
            width={88}
            height={26}
            className="h-6 w-auto object-contain"
          />
        </Link>
        {currentSemester ? (
          <div className="hidden items-center gap-2 truncate rounded-full border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground xl:flex">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {currentSemester.academicYear.name} &middot; {currentSemester.name}
            </span>
          </div>
        ) : (
          <span className="hidden text-xs text-muted-foreground xl:inline">
            No active academic session
          </span>
        )}
      </div>

      <div className="flex flex-1 justify-center px-2">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />

        <Link
          href="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>

        <div className="hidden flex-col items-end leading-tight sm:flex">
          <span className="text-sm font-medium text-foreground">
            {ctx.displayName}
          </span>
          <Badge variant="secondary" className="mt-0.5 px-1.5 py-0 text-[10px]">
            {ctx.role}
          </Badge>
        </div>

        <UserButton />
      </div>
    </header>
  );
}
