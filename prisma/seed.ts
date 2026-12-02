import {
  PrismaClient,
  Role,
  AdminPermission,
  UserSex,
  SemesterType,
  CourseType,
  DayOfWeek,
  FeeType,
  PaymentMethod,
  PaymentStatus,
  ResultStatus,
  NotificationType,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding University Management System...");

  // 1. System Settings
  const settings = [
    {
      key: "university_profile",
      value: {
        name: "HIPE — The Career Builder",
        shortName: "HIPE",
        motto: "The Career Builder / Le Bâtisseur des Carrières",
        address: "Cameroon",
        email: "registrar@hipe.edu.cm",
        phone: "+237 222 000 100",
        currency: "XAF",
      },
    },
    {
      key: "academic_config",
      value: {
        matriculePattern: "HIPE-{YEAR}-{DEPT}-{SEQ}",
        requireFeeClearanceForRegistration: false,
        defaultMinCredits: 12,
        defaultMaxCredits: 30,
      },
    },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  // 2. Default Grading Policy (100-point scale: CA /30 + Exam /70, 4.0 GPA)
  const policy = await prisma.gradingPolicy.upsert({
    where: { name: "Standard University 100-Point / 4.0 GPA" },
    update: {},
    create: {
      name: "Standard University 100-Point / 4.0 GPA",
      isDefault: true,
      maxMark: 100,
      caWeight: 30,
      examWeight: 70,
      passMark: 50,
      gpaScale: 4.0,
      probationGpaThreshold: 2.0,
      boundaries: {
        create: [
          { letter: "A", minScore: 80, maxScore: 100, gradePoint: 4.0, remark: "Excellent" },
          { letter: "B+", minScore: 70, maxScore: 79.99, gradePoint: 3.5, remark: "Very Good" },
          { letter: "B", minScore: 60, maxScore: 69.99, gradePoint: 3.0, remark: "Good" },
          { letter: "C+", minScore: 55, maxScore: 59.99, gradePoint: 2.5, remark: "Fair" },
          { letter: "C", minScore: 50, maxScore: 54.99, gradePoint: 2.0, remark: "Pass" },
          { letter: "F", minScore: 0, maxScore: 49.99, gradePoint: 0.0, remark: "Fail" },
        ],
      },
    },
  });

  // 3. Academic Levels (100 - 500)
  const levelDefs = [
    { code: "100", name: "Level 100", order: 1 },
    { code: "200", name: "Level 200", order: 2 },
    { code: "300", name: "Level 300", order: 3 },
    { code: "400", name: "Level 400", order: 4 },
    { code: "500", name: "Level 500", order: 5 },
  ];
  const levels: Record<string, string> = {};
  for (const l of levelDefs) {
    const rec = await prisma.academicLevel.upsert({
      where: { code: l.code },
      update: {},
      create: l,
    });
    levels[l.code] = rec.id;
  }

  // 4. Faculties & Departments
  const fset = await prisma.faculty.upsert({
    where: { code: "FSET" },
    update: {},
    create: {
      code: "FSET",
      name: "Faculty of Science, Engineering & Technology",
      deanName: "Prof. Emmanuel Ndongo",
    },
  });

  const fbm = await prisma.faculty.upsert({
    where: { code: "FBM" },
    update: {},
    create: {
      code: "FBM",
      name: "Faculty of Business & Management",
      deanName: "Prof. Clarisse Fotso",
    },
  });

  const cscDept = await prisma.department.upsert({
    where: { code: "CSC" },
    update: {},
    create: {
      code: "CSC",
      name: "Computer Science",
      headName: "Dr. Samuel Tchoua",
      facultyId: fset.id,
    },
  });

  const eeeDept = await prisma.department.upsert({
    where: { code: "EEE" },
    update: {},
    create: {
      code: "EEE",
      name: "Electrical & Electronic Engineering",
      headName: "Dr. Marie-Claire Mbarga",
      facultyId: fset.id,
    },
  });

  const accDept = await prisma.department.upsert({
    where: { code: "ACC" },
    update: {},
    create: {
      code: "ACC",
      name: "Accounting & Finance",
      headName: "Dr. Patrick Nkem",
      facultyId: fbm.id,
    },
  });

  // 5. Programmes
  const bscCs = await prisma.programme.upsert({
    where: { code: "BSC-CSC" },
    update: {},
    create: {
      code: "BSC-CSC",
      name: "BSc Computer Science",
      degreeType: "BSc",
      durationYears: 3,
      minCreditsToGraduate: 180,
      departmentId: cscDept.id,
    },
  });

  const bengEee = await prisma.programme.upsert({
    where: { code: "BENG-EEE" },
    update: {},
    create: {
      code: "BENG-EEE",
      name: "BEng Electrical Engineering",
      degreeType: "BEng",
      durationYears: 4,
      minCreditsToGraduate: 240,
      departmentId: eeeDept.id,
    },
  });

  const bbaAcc = await prisma.programme.upsert({
    where: { code: "BBA-ACC" },
    update: {},
    create: {
      code: "BBA-ACC",
      name: "BBA Accounting & Finance",
      degreeType: "BBA",
      durationYears: 3,
      minCreditsToGraduate: 180,
      departmentId: accDept.id,
    },
  });

  // 6. Academic Year & Semesters
  const ay = await prisma.academicYear.upsert({
    where: { name: "2025/2026" },
    update: { isCurrent: true },
    create: {
      name: "2025/2026",
      startDate: new Date("2025-10-01"),
      endDate: new Date("2026-07-31"),
      isCurrent: true,
    },
  });

  const sem1 = await prisma.semester.upsert({
    where: { academicYearId_type: { academicYearId: ay.id, type: SemesterType.FIRST } },
    update: { isCurrent: true, registrationOpen: true },
    create: {
      academicYearId: ay.id,
      name: "First Semester 2025/2026",
      type: SemesterType.FIRST,
      startDate: new Date("2025-10-01"),
      endDate: new Date("2026-02-15"),
      isCurrent: true,
      registrationOpen: true,
      registrationStart: new Date("2025-09-15"),
      registrationEnd: new Date("2026-12-31"),
      minCredits: 12,
      maxCredits: 30,
    },
  });

  await prisma.semester.upsert({
    where: { academicYearId_type: { academicYearId: ay.id, type: SemesterType.SECOND } },
    update: {},
    create: {
      academicYearId: ay.id,
      name: "Second Semester 2025/2026",
      type: SemesterType.SECOND,
      startDate: new Date("2026-03-01"),
      endDate: new Date("2026-07-15"),
      isCurrent: false,
      registrationOpen: false,
      minCredits: 12,
      maxCredits: 30,
    },
  });

  // 7. Users (Super Admin, Lecturers, Students)
  const adminUser = await prisma.user.upsert({
    where: { email: "ndipmunk@gmail.com" },
    update: {},
    create: {
      id: "seed_admin_1",
      username: "admin venick",
      email: "ndipmunk@gmail.com",
      role: Role.ADMIN,
      adminProfile: {
        create: {
          firstName: "University",
          lastName: "Administrator",
          phone: "+237 670 000 001",
          isSuperAdmin: true,
          permissions: Object.values(AdminPermission),
        },
      },
    },
  });


  const lec1User = await prisma.user.upsert({
    where: { email: "s.tchoua@aiu.edu.cm" },
    update: {},
    create: {
      id: "seed_lecturer_1",
      username: "dr.tchoua",
      email: "s.tchoua@aiu.edu.cm",
      role: Role.LECTURER,
      lecturer: {
        create: {
          staffId: "AIU-LEC-001",
          firstName: "Samuel",
          lastName: "Tchoua",
          email: "s.tchoua@aiu.edu.cm",
          phone: "+237 677 111 222",
          sex: UserSex.MALE,
          title: "Dr.",
          specialization: "Distributed Systems & Algorithms",
          departmentId: cscDept.id,
        },
      },
    },
    include: { lecturer: true },
  });

  const lec2User = await prisma.user.upsert({
    where: { email: "p.nkem@aiu.edu.cm" },
    update: {},
    create: {
      id: "seed_lecturer_2",
      username: "dr.nkem",
      email: "p.nkem@aiu.edu.cm",
      role: Role.LECTURER,
      lecturer: {
        create: {
          staffId: "AIU-LEC-002",
          firstName: "Patrick",
          lastName: "Nkem",
          email: "p.nkem@aiu.edu.cm",
          phone: "+237 699 333 444",
          sex: UserSex.MALE,
          title: "Dr.",
          specialization: "Corporate Finance",
          departmentId: accDept.id,
        },
      },
    },
    include: { lecturer: true },
  });

  const stu1User = await prisma.user.upsert({
    where: { email: "alice.mbarga@student.aiu.edu.cm" },
    update: {},
    create: {
      id: "seed_student_1",
      username: "alice.mbarga",
      email: "alice.mbarga@student.aiu.edu.cm",
      role: Role.STUDENT,
      student: {
        create: {
          matricule: "AIU-2025-CSC-0001",
          firstName: "Alice",
          lastName: "Mbarga",
          email: "alice.mbarga@student.aiu.edu.cm",
          phone: "+237 671 234 567",
          address: "Bastos, Yaoundé",
          sex: UserSex.FEMALE,
          dob: new Date("2004-05-14"),
          programmeId: bscCs.id,
          currentLevelId: levels["100"],
          admissionYearId: ay.id,
        },
      },
    },
    include: { student: true },
  });

  const stu2User = await prisma.user.upsert({
    where: { email: "brice.kamga@student.aiu.edu.cm" },
    update: {},
    create: {
      id: "seed_student_2",
      username: "brice.kamga",
      email: "brice.kamga@student.aiu.edu.cm",
      role: Role.STUDENT,
      student: {
        create: {
          matricule: "AIU-2025-CSC-0002",
          firstName: "Brice",
          lastName: "Kamga",
          email: "brice.kamga@student.aiu.edu.cm",
          phone: "+237 690 987 654",
          address: "Bonapriso, Douala",
          sex: UserSex.MALE,
          dob: new Date("2003-11-22"),
          programmeId: bscCs.id,
          currentLevelId: levels["200"],
          admissionYearId: ay.id,
        },
      },
    },
    include: { student: true },
  });

  // 8. Courses & Prerequisite
  const csc101 = await prisma.course.upsert({
    where: { code: "CSC101" },
    update: {},
    create: {
      code: "CSC101",
      title: "Introduction to Computer Science & Programming",
      creditUnits: 6,
      courseType: CourseType.COMPULSORY,
      departmentId: cscDept.id,
      programmeId: bscCs.id,
      levelId: levels["100"],
      semesterType: SemesterType.FIRST,
    },
  });

  const csc103 = await prisma.course.upsert({
    where: { code: "CSC103" },
    update: {},
    create: {
      code: "CSC103",
      title: "Discrete Mathematics",
      creditUnits: 6,
      courseType: CourseType.COMPULSORY,
      departmentId: cscDept.id,
      programmeId: bscCs.id,
      levelId: levels["100"],
      semesterType: SemesterType.FIRST,
    },
  });

  const csc201 = await prisma.course.upsert({
    where: { code: "CSC201" },
    update: {},
    create: {
      code: "CSC201",
      title: "Data Structures & Algorithms",
      creditUnits: 6,
      courseType: CourseType.COMPULSORY,
      departmentId: cscDept.id,
      programmeId: bscCs.id,
      levelId: levels["200"],
      semesterType: SemesterType.FIRST,
    },
  });

  const acc101 = await prisma.course.upsert({
    where: { code: "ACC101" },
    update: {},
    create: {
      code: "ACC101",
      title: "Principles of Financial Accounting",
      creditUnits: 6,
      courseType: CourseType.ELECTIVE,
      departmentId: accDept.id,
      programmeId: bbaAcc.id,
      levelId: levels["100"],
      semesterType: SemesterType.FIRST,
    },
  });

  await prisma.coursePrerequisite.upsert({
    where: { courseId_prerequisiteId: { courseId: csc201.id, prerequisiteId: csc101.id } },
    update: {},
    create: { courseId: csc201.id, prerequisiteId: csc101.id },
  });

  // 9. Allocations & Timetables
  if (lec1User.lecturer && lec2User.lecturer) {
    const alloc1 = await prisma.courseAllocation.upsert({
      where: {
        courseId_lecturerId_semesterId: {
          courseId: csc101.id,
          lecturerId: lec1User.lecturer.id,
          semesterId: sem1.id,
        },
      },
      update: {},
      create: {
        courseId: csc101.id,
        lecturerId: lec1User.lecturer.id,
        semesterId: sem1.id,
      },
    });

    await prisma.courseAllocation.upsert({
      where: {
        courseId_lecturerId_semesterId: {
          courseId: csc103.id,
          lecturerId: lec1User.lecturer.id,
          semesterId: sem1.id,
        },
      },
      update: {},
      create: {
        courseId: csc103.id,
        lecturerId: lec1User.lecturer.id,
        semesterId: sem1.id,
      },
    });

    await prisma.courseAllocation.upsert({
      where: {
        courseId_lecturerId_semesterId: {
          courseId: acc101.id,
          lecturerId: lec2User.lecturer.id,
          semesterId: sem1.id,
        },
      },
      update: {},
      create: {
        courseId: acc101.id,
        lecturerId: lec2User.lecturer.id,
        semesterId: sem1.id,
      },
    });

    const existingTt = await prisma.classTimetable.findFirst({
      where: { courseAllocationId: alloc1.id },
    });
    if (!existingTt) {
      await prisma.classTimetable.create({
        data: {
          courseAllocationId: alloc1.id,
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: "08:00",
          endTime: "10:00",
          venue: "Amphi 300 - Science Block",
        },
      });
    }
  }

  // 10. Sample Registration, Published Result, Fee Structure & Payment
  if (stu1User.student) {
    const reg1 = await prisma.courseRegistration.upsert({
      where: {
        studentId_courseId_semesterId: {
          studentId: stu1User.student.id,
          courseId: csc101.id,
          semesterId: sem1.id,
        },
      },
      update: {},
      create: {
        studentId: stu1User.student.id,
        courseId: csc101.id,
        semesterId: sem1.id,
      },
    });

    await prisma.courseResult.upsert({
      where: { registrationId: reg1.id },
      update: {},
      create: {
        registrationId: reg1.id,
        gradingPolicyId: policy.id,
        caScore: 5.0,
        examScore: 11.5,
        totalScore: 16.5,
        letterGrade: "A",
        gradePoint: 4.0,
        isPassed: true,
        status: ResultStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });

    await prisma.semesterSummary.upsert({
      where: {
        studentId_semesterId: {
          studentId: stu1User.student.id,
          semesterId: sem1.id,
        },
      },
      update: {},
      create: {
        studentId: stu1User.student.id,
        semesterId: sem1.id,
        creditsAttempted: 6,
        creditsEarned: 6,
        semesterGpa: 4.0,
        cgpa: 4.0,
      },
    });

    // Fee Structure & Student Fee Account
    const existingFee = await prisma.feeStructure.findFirst({
      where: { name: "Annual Undergraduate Tuition", academicYearId: ay.id },
    });
    if (!existingFee) {
      await prisma.feeStructure.createMany({
        data: [
          {
            name: "Annual Undergraduate Tuition",
            feeType: FeeType.TUITION,
            amount: 350000,
            programmeId: bscCs.id,
            academicYearId: ay.id,
          },
          {
            name: "University Registration Fee",
            feeType: FeeType.REGISTRATION,
            amount: 50000,
            academicYearId: ay.id,
          },
          {
            name: "Examination Fee",
            feeType: FeeType.EXAMINATION,
            amount: 25000,
            academicYearId: ay.id,
          },
        ],
      });
    }

    const account = await prisma.studentFeeAccount.upsert({
      where: {
        studentId_academicYearId_semesterId: {
          studentId: stu1User.student.id,
          academicYearId: ay.id,
          semesterId: sem1.id,
        },
      },
      update: {},
      create: {
        studentId: stu1User.student.id,
        academicYearId: ay.id,
        semesterId: sem1.id,
        totalBilled: 425000,
        totalDiscount: 0,
        totalPaid: 200000,
        balance: 225000,
      },
    });

    await prisma.payment.upsert({
      where: { idempotencyKey: "seed_payment_1" },
      update: {},
      create: {
        feeAccountId: account.id,
        studentId: stu1User.student.id,
        amount: 200000,
        currency: "XAF",
        method: PaymentMethod.MTN_MOMO,
        phoneNumber: "+237671234567",
        provider: "sandbox",
        providerRef: "SBX-MOMO-2025-0001",
        idempotencyKey: "seed_payment_1",
        receiptNumber: "AIU-RCP-2025-0001",
        status: PaymentStatus.SUCCESS,
        verifiedAt: new Date(),
      },
    });
  }

  // 11. Announcements & Notifications
  const existingAnn = await prisma.announcement.findFirst({
    where: { title: "Welcome to 2025/2026 Academic Year" },
  });
  if (!existingAnn) {
    await prisma.announcement.create({
      data: {
        title: "Welcome to 2025/2026 Academic Year",
        content:
          "Course registration for First Semester 2025/2026 is now open. Students should register for compulsory and elective courses before the deadline.",
        createdById: adminUser.id,
      },
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: stu1User.id,
        title: "Course Registration Open",
        message: "First Semester 2025/2026 course registration is open.",
        type: NotificationType.ACADEMIC,
        link: "/student/registration",
      },
    ],
    skipDuplicates: true,
  });

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
