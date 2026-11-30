import { auth, currentUser } from "@clerk/nextjs/server";
import { AdminPermission, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { normalizeRole } from "@/lib/settings";

export interface AuthContext {
  userId: string;
  role: Role;
  email: string;
  displayName: string;
  isSuperAdmin: boolean;
  permissions: AdminPermission[];
  lecturerId?: string;
  studentId?: string;
}

export class AuthorizationError extends Error {
  statusCode: number;
  constructor(message = "Forbidden: insufficient permissions", statusCode = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

export function mapRoleStringToEnum(roleStr: string | null | undefined): Role | null {
  const norm = normalizeRole(roleStr);
  if (norm === "admin") return Role.ADMIN;
  if (norm === "lecturer") return Role.LECTURER;
  if (norm === "student") return Role.STUDENT;
  return null;
}

export async function getCurrentUserContext(): Promise<AuthContext | null> {
  let userId: string | null = null;
  let sessionClaims: Record<string, unknown> | null = null;
  try {
    const res = await auth();
    userId = res.userId;
    sessionClaims = (res.sessionClaims as Record<string, unknown> | null) ?? null;
  } catch {
    return null;
  }
  if (!userId) return null;

  const claimRole = mapRoleStringToEnum(
    (sessionClaims?.metadata as { role?: string } | undefined)?.role
  );

  let dbUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      adminProfile: true,
      lecturer: true,
      student: true,
    },
  });

  // Auto-link or bootstrap Admin record from Clerk publicMetadata if not yet linked by Clerk userId
  if (!dbUser) {
    const clerkUser = await currentUser();
    const resolvedRole =
      claimRole ?? mapRoleStringToEnum(clerkUser?.publicMetadata?.role as string | undefined);
    const email =
      clerkUser?.emailAddresses?.[0]?.emailAddress ?? `${userId}@university.local`;
    const username = clerkUser?.username ?? email.split("@")[0] ?? userId;
    const firstName = clerkUser?.firstName ?? username;
    const lastName = clerkUser?.lastName ?? "User";

    // First check if a seeded DB user exists with this email
    const byEmail = await prisma.user.findUnique({
      where: { email },
      include: { adminProfile: true, lecturer: true, student: true },
    });

    if (byEmail) {
      dbUser = byEmail;
    } else if (resolvedRole === Role.ADMIN) {
      dbUser = await prisma.user.create({
        data: {
          id: userId,
          username,
          email,
          role: Role.ADMIN,
          adminProfile: {
            create: {
              firstName,
              lastName,
              isSuperAdmin: true,
              permissions: Object.values(AdminPermission),
            },
          },
        },
        include: { adminProfile: true, lecturer: true, student: true },
      });
    }
  }

  if (!dbUser || !dbUser.isActive) return null;

  const displayName = dbUser.adminProfile
    ? `${dbUser.adminProfile.firstName} ${dbUser.adminProfile.lastName}`
    : dbUser.lecturer
      ? `${dbUser.lecturer.title ? dbUser.lecturer.title + " " : ""}${dbUser.lecturer.firstName} ${dbUser.lecturer.lastName}`
      : dbUser.student
        ? `${dbUser.student.firstName} ${dbUser.student.lastName}`
        : dbUser.username;

  return {
    userId: dbUser.id,
    role: dbUser.role,
    email: dbUser.email,
    displayName,
    isSuperAdmin: dbUser.adminProfile?.isSuperAdmin ?? false,
    permissions: dbUser.adminProfile?.permissions ?? [],
    lecturerId: dbUser.lecturer?.id,
    studentId: dbUser.student?.id,
  };
}

export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    throw new AuthorizationError("Unauthorized: please sign in", 401);
  }
  return ctx;
}

export function hasRole(ctx: AuthContext, allowed: Role[]): boolean {
  return allowed.includes(ctx.role);
}

export async function requireRole(allowed: Role[]): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (!hasRole(ctx, allowed)) {
    throw new AuthorizationError("Forbidden: role not permitted", 403);
  }
  return ctx;
}

export function hasAdminPermission(
  ctx: AuthContext,
  permission: AdminPermission
): boolean {
  if (ctx.role !== Role.ADMIN) return false;
  return ctx.isSuperAdmin || ctx.permissions.includes(permission);
}

export async function requireAdminPermission(
  permission: AdminPermission
): Promise<AuthContext> {
  const ctx = await requireRole([Role.ADMIN]);
  if (!hasAdminPermission(ctx, permission)) {
    throw new AuthorizationError(
      `Forbidden: missing admin permission ${permission}`,
      403
    );
  }
  return ctx;
}

export async function assertLecturerOwnsAllocation(
  ctx: AuthContext,
  allocationId: string
): Promise<void> {
  if (ctx.role === Role.ADMIN) return;
  if (ctx.role !== Role.LECTURER || !ctx.lecturerId) {
    throw new AuthorizationError("Forbidden: lecturer access required", 403);
  }
  const allocation = await prisma.courseAllocation.findUnique({
    where: { id: allocationId },
    select: { lecturerId: true },
  });
  if (!allocation || allocation.lecturerId !== ctx.lecturerId) {
    throw new AuthorizationError(
      "Forbidden: you are not assigned to this course",
      403
    );
  }
}

export function assertStudentSelfOrAdmin(
  ctx: AuthContext,
  targetStudentId: string
): void {
  if (ctx.role === Role.ADMIN) return;
  if (ctx.role === Role.STUDENT && ctx.studentId === targetStudentId) return;
  throw new AuthorizationError(
    "Forbidden: you can only access your own academic and financial records",
    403
  );
}
