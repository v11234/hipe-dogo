"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  AdminPermission,
  AttendanceStatus,
  DayOfWeek,
  NotificationType,
  Role,
} from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  assertLecturerOwnsAllocation,
  requireAdminPermission,
  requireRole,
} from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { sendNotification } from "@/lib/notifications";
import { ActionResult } from "@/lib/types";

// --- CLASS & EXAM TIMETABLES ---

const classTimetableSchema = z.object({
  courseAllocationId: z.string().min(1),
  dayOfWeek: z.nativeEnum(DayOfWeek),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  venue: z.string().trim().min(2),
});

export async function createClassTimetable(
  input: z.infer<typeof classTimetableSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = classTimetableSchema.parse(input);
    const rec = await prisma.classTimetable.create({ data });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "CREATE_CLASS_TIMETABLE",
      entityType: "ClassTimetable",
      entityId: rec.id,
    });
    revalidatePath("/timetables/classes");
    return { success: true, message: "Lecture slot scheduled." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to schedule lecture",
    };
  }
}

export async function deleteClassTimetable(id: string): Promise<ActionResult> {
  try {
    await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.classTimetable.delete({ where: { id } });
    revalidatePath("/timetables/classes");
    return { success: true, message: "Lecture slot removed." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to remove slot",
    };
  }
}

const examTimetableSchema = z.object({
  courseId: z.string().min(1),
  semesterId: z.string().min(1),
  examDate: z.coerce.date(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  venue: z.string().trim().min(2),
  notes: z.string().trim().optional(),
});

export async function createExamTimetable(
  input: z.infer<typeof examTimetableSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = examTimetableSchema.parse(input);
    const rec = await prisma.examTimetable.create({
      data: { ...data, notes: data.notes || null },
    });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "CREATE_EXAM_TIMETABLE",
      entityType: "ExamTimetable",
      entityId: rec.id,
    });
    revalidatePath("/timetables/exams");
    return { success: true, message: "Examination scheduled." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to schedule exam",
    };
  }
}

export async function deleteExamTimetable(id: string): Promise<ActionResult> {
  try {
    await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.examTimetable.delete({ where: { id } });
    revalidatePath("/timetables/exams");
    return { success: true, message: "Exam slot removed." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to remove exam slot",
    };
  }
}

// --- ATTENDANCE ---

export async function recordAttendanceSession(input: {
  courseAllocationId: string;
  date: string;
  topic?: string;
  entries: { studentId: string; status: AttendanceStatus; remark?: string }[];
}): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);
    await assertLecturerOwnsAllocation(ctx, input.courseAllocationId);

    const session = await prisma.attendanceSession.create({
      data: {
        courseAllocationId: input.courseAllocationId,
        date: new Date(input.date),
        topic: input.topic || null,
        createdById: ctx.userId,
        records: {
          create: input.entries.map((e) => ({
            studentId: e.studentId,
            status: e.status,
            remark: e.remark || null,
          })),
        },
      },
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "RECORD_ATTENDANCE",
      entityType: "AttendanceSession",
      entityId: session.id,
      metadata: { count: input.entries.length },
    });

    revalidatePath("/attendance");
    return { success: true, message: "Attendance recorded." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to record attendance",
    };
  }
}

// --- LEARNING MATERIALS ---

const materialSchema = z.object({
  courseAllocationId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().optional(),
  fileUrl: z.string().url(),
  publicId: z.string().optional(),
  fileType: z.string().default("application/pdf"),
  fileSize: z.coerce.number().int().min(0).default(0),
});

export async function createLearningMaterial(
  input: z.infer<typeof materialSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);
    const data = materialSchema.parse(input);
    await assertLecturerOwnsAllocation(ctx, data.courseAllocationId);

    await prisma.learningMaterial.create({
      data: {
        ...data,
        description: data.description || null,
        publicId: data.publicId || null,
        uploadedById: ctx.userId,
      },
    });

    revalidatePath("/materials");
    return { success: true, message: "Learning material uploaded." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save material",
    };
  }
}

export async function deleteLearningMaterial(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);
    const mat = await prisma.learningMaterial.findUnique({ where: { id } });
    if (!mat) return { success: false, error: "Material not found." };
    await assertLecturerOwnsAllocation(ctx, mat.courseAllocationId);
    await prisma.learningMaterial.delete({ where: { id } });
    revalidatePath("/materials");
    return { success: true, message: "Material deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete material",
    };
  }
}

// --- ASSIGNMENTS & SUBMISSIONS ---

const assignmentSchema = z.object({
  courseAllocationId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().optional(),
  attachmentUrl: z.string().url().optional().or(z.literal("")),
  maxScore: z.coerce.number().min(1).max(100).default(20),
  dueDate: z.coerce.date(),
});

export async function createAssignment(
  input: z.infer<typeof assignmentSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);
    const data = assignmentSchema.parse(input);
    await assertLecturerOwnsAllocation(ctx, data.courseAllocationId);

    await prisma.assignment.create({
      data: {
        courseAllocationId: data.courseAllocationId,
        title: data.title,
        description: data.description || null,
        attachmentUrl: data.attachmentUrl || null,
        maxScore: data.maxScore,
        dueDate: data.dueDate,
        createdById: ctx.userId,
      },
    });

    revalidatePath("/assignments");
    return { success: true, message: "Assignment created." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create assignment",
    };
  }
}

export async function submitAssignment(input: {
  assignmentId: string;
  fileUrl?: string;
  notes?: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.STUDENT]);
    if (!ctx.studentId) return { success: false, error: "Student profile missing." };

    const assignment = await prisma.assignment.findUnique({
      where: { id: input.assignmentId },
      include: { courseAllocation: true },
    });
    if (!assignment) return { success: false, error: "Assignment not found." };

    // Verify student is registered in this course & semester
    const reg = await prisma.courseRegistration.findUnique({
      where: {
        studentId_courseId_semesterId: {
          studentId: ctx.studentId,
          courseId: assignment.courseAllocation.courseId,
          semesterId: assignment.courseAllocation.semesterId,
        },
      },
    });
    if (!reg) {
      return { success: false, error: "You are not enrolled in this course." };
    }

    await prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: assignment.id,
          studentId: ctx.studentId,
        },
      },
      update: {
        fileUrl: input.fileUrl || null,
        notes: input.notes || null,
        submittedAt: new Date(),
      },
      create: {
        assignmentId: assignment.id,
        studentId: ctx.studentId,
        fileUrl: input.fileUrl || null,
        notes: input.notes || null,
      },
    });

    revalidatePath("/assignments");
    revalidatePath(`/assignments/${assignment.id}`);
    return { success: true, message: "Assignment submitted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to submit assignment",
    };
  }
}

export async function gradeAssignmentSubmission(input: {
  submissionId: string;
  score: number;
  feedback?: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);
    const sub = await prisma.assignmentSubmission.findUnique({
      where: { id: input.submissionId },
      include: {
        assignment: true,
        student: true,
      },
    });
    if (!sub) return { success: false, error: "Submission not found." };
    await assertLecturerOwnsAllocation(ctx, sub.assignment.courseAllocationId);

    if (input.score < 0 || input.score > sub.assignment.maxScore) {
      return {
        success: false,
        error: `Score must be between 0 and ${sub.assignment.maxScore}.`,
      };
    }

    await prisma.assignmentSubmission.update({
      where: { id: sub.id },
      data: {
        score: input.score,
        feedback: input.feedback || null,
        gradedAt: new Date(),
        gradedById: ctx.userId,
      },
    });

    await sendNotification({
      userId: sub.student.userId,
      title: `Assignment Graded: ${sub.assignment.title}`,
      message: `You scored ${input.score}/${sub.assignment.maxScore}.`,
      type: NotificationType.ACADEMIC,
      link: `/assignments/${sub.assignmentId}`,
    });

    revalidatePath(`/assignments/${sub.assignmentId}`);
    return { success: true, message: "Submission graded." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to grade submission",
    };
  }
}
