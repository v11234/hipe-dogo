import fs from "fs";
import path from "path";
import { createClerkClient } from "@clerk/backend";
import {
  AdminPermission,
  PrismaClient,
  Role,
  UserSex,
} from "@prisma/client";

// Load .env without requiring external dotenv package
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const prisma = new PrismaClient();

const TEST_USERS = [
  {
    role: "admin" as const,
    prismaRole: Role.ADMIN,
    username: "vanettijunior",
    email: "vanettijunior@gmail.com",
    password: "Vanetti123",
    firstName: "Vanetti",
    lastName: "Junior",
  },
  {
    role: "admin" as const,
    prismaRole: Role.ADMIN,
    username: "venick",
    email: "ndipmunk@gmail.com",
    password: "hipeuniversity@2026",
    firstName: "University",
    lastName: "Administrator",
  },
  {
    role: "admin" as const,
    prismaRole: Role.ADMIN,
    username: "Vanetti",
    email: "Vanettijunior@gmail.com",
    password: "Vanetti123",
    firstName: "University",
    lastName: "Administrator",
  },
  {
    role: "lecturer" as const,
    prismaRole: Role.LECTURER,
    username: "ums_lecturer",
    email: "lecturer@aiu.edu.cm",
    password: "ApexLecturer@2026!",
    firstName: "Samuel",
    lastName: "Tchoua",
  },
  {
    role: "student" as const,
    prismaRole: Role.STUDENT,
    username: "ums_student",
    email: "student@aiu.edu.cm",
    password: "ApexStudent@2026!",
    firstName: "Alice",
    lastName: "Mbarga",
  },
];

async function main() {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing CLERK_SECRET_KEY in .env");
  }

  const clerk = createClerkClient({ secretKey });

  // Ensure base academic entities exist (run `npx prisma db seed` first)
  const [dept, prog, level100, ay] = await Promise.all([
    prisma.department.findFirst(),
    prisma.programme.findFirst(),
    prisma.academicLevel.findFirst({ orderBy: { order: "asc" } }),
    prisma.academicYear.findFirst({ where: { isCurrent: true } }),
  ]);

  if (!dept || !prog || !level100 || !ay) {
    throw new Error(
      "Academic base data missing. Run `npx prisma db push` and `npx prisma db seed` first."
    );
  }

  console.log("Provisioning Clerk + Neon test accounts...\n");

  for (const u of TEST_USERS) {
    const existingList = await clerk.users.getUserList({
      emailAddress: [u.email],
    });

    let clerkUser = existingList.data[0];
    if (!clerkUser) {
      clerkUser = await clerk.users.createUser({
        username: u.username,
        emailAddress: [u.email],
        password: u.password,
        skipPasswordChecks: true,
        firstName: u.firstName,
        lastName: u.lastName,
        publicMetadata: { role: u.role },
      });
      console.log(`Created Clerk user: ${u.email} (${u.role})`);
    } else {
      await clerk.users.updateUser(clerkUser.id, {
        password: u.password,
        skipPasswordChecks: true,
        publicMetadata: { role: u.role },
      });
      console.log(`Updated existing Clerk user: ${u.email} (${u.role})`);
    }

    // Remove any seeded placeholder with the same email/username before linking real Clerk ID
    await prisma.user.deleteMany({
      where: {
        OR: [{ email: u.email }, { username: u.username }],
        NOT: { id: clerkUser.id },
      },
    });

    await prisma.user.upsert({
      where: { id: clerkUser.id },
      update: {
        email: u.email,
        username: u.username,
        role: u.prismaRole,
        isActive: true,
      },
      create: {
        id: clerkUser.id,
        email: u.email,
        username: u.username,
        role: u.prismaRole,
      },
    });

    if (u.prismaRole === Role.ADMIN) {
      await prisma.adminProfile.upsert({
        where: { userId: clerkUser.id },
        update: {
          isSuperAdmin: true,
          permissions: Object.values(AdminPermission),
        },
        create: {
          userId: clerkUser.id,
          firstName: u.firstName,
          lastName: u.lastName,
          isSuperAdmin: true,
          permissions: Object.values(AdminPermission),
        },
      });
    } else if (u.prismaRole === Role.LECTURER) {
      const lec = await prisma.lecturer.upsert({
        where: { userId: clerkUser.id },
        update: {},
        create: {
          userId: clerkUser.id,
          staffId: "AIU-LEC-TEST-01",
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          sex: UserSex.MALE,
          title: "Dr.",
          specialization: "Software Engineering",
          departmentId: dept.id,
        },
      });
      // Allocate first available course in current semester
      const [sem, course] = await Promise.all([
        prisma.semester.findFirst({ where: { isCurrent: true } }),
        prisma.course.findFirst(),
      ]);
      if (sem && course) {
        await prisma.courseAllocation.upsert({
          where: {
            courseId_lecturerId_semesterId: {
              courseId: course.id,
              lecturerId: lec.id,
              semesterId: sem.id,
            },
          },
          update: {},
          create: {
            courseId: course.id,
            lecturerId: lec.id,
            semesterId: sem.id,
          },
        });
      }
    } else if (u.prismaRole === Role.STUDENT) {
      const stu = await prisma.student.upsert({
        where: { userId: clerkUser.id },
        update: {},
        create: {
          userId: clerkUser.id,
          matricule: "AIU-2025-TEST-0001",
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          phone: "+237671234567",
          sex: UserSex.FEMALE,
          dob: new Date("2004-05-14"),
          programmeId: prog.id,
          currentLevelId: level100.id,
          admissionYearId: ay.id,
        },
      });
      const sem = await prisma.semester.findFirst({ where: { isCurrent: true } });
      if (sem) {
        await prisma.studentFeeAccount.upsert({
          where: {
            studentId_academicYearId_semesterId: {
              studentId: stu.id,
              academicYearId: ay.id,
              semesterId: sem.id,
            },
          },
          update: {},
          create: {
            studentId: stu.id,
            academicYearId: ay.id,
            semesterId: sem.id,
            totalBilled: 425000,
            totalDiscount: 0,
            totalPaid: 0,
            balance: 425000,
          },
        });
      }
    }
  }

  console.log("\nAll 3 test accounts are ready!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
