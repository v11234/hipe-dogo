import { describe, expect, it } from "vitest";
import { AdminPermission, Role } from "@prisma/client";
import {
  assertStudentSelfOrAdmin,
  AuthContext,
  hasAdminPermission,
  hasRole,
} from "@/lib/auth";
import { normalizeRole } from "@/lib/settings";

describe("3-Role RBAC & Authorization Guards", () => {
  const superAdmin: AuthContext = {
    userId: "u_admin_1",
    role: Role.ADMIN,
    email: "admin@aiu.edu.cm",
    displayName: "Super Admin",
    isSuperAdmin: true,
    permissions: [],
  };

  const financeAdmin: AuthContext = {
    userId: "u_admin_2",
    role: Role.ADMIN,
    email: "finance@aiu.edu.cm",
    displayName: "Finance Admin",
    isSuperAdmin: false,
    permissions: [AdminPermission.MANAGE_FINANCE],
  };

  const studentA: AuthContext = {
    userId: "u_stu_1",
    role: Role.STUDENT,
    email: "a@aiu.edu.cm",
    displayName: "Student A",
    isSuperAdmin: false,
    permissions: [],
    studentId: "stu_a",
  };

  it("normalizes only the 3 valid university roles and rejects parent/teacher", () => {
    expect(normalizeRole("ADMIN")).toBe("admin");
    expect(normalizeRole("lecturer")).toBe("lecturer");
    expect(normalizeRole("Student")).toBe("student");
    expect(normalizeRole("parent")).toBeNull();
    expect(normalizeRole("teacher")).toBeNull();
  });

  it("enforces granular admin permissions while granting super admin all", () => {
    expect(hasAdminPermission(superAdmin, AdminPermission.APPROVE_RESULTS)).toBe(true);
    expect(hasAdminPermission(financeAdmin, AdminPermission.MANAGE_FINANCE)).toBe(true);
    expect(hasAdminPermission(financeAdmin, AdminPermission.APPROVE_RESULTS)).toBe(false);
    expect(hasRole(studentA, [Role.ADMIN, Role.LECTURER])).toBe(false);
  });

  it("prevents students from accessing other students' private records", () => {
    expect(() => assertStudentSelfOrAdmin(studentA, "stu_a")).not.toThrow();
    expect(() => assertStudentSelfOrAdmin(superAdmin, "stu_a")).not.toThrow();
    expect(() => assertStudentSelfOrAdmin(studentA, "stu_b")).toThrow(/Forbidden/);
  });
});
