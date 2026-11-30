import { describe, expect, it } from "vitest";
import {
  calculateCgpa,
  calculateCourseGrade,
  calculateSemesterGpa,
  DEFAULT_GRADING_POLICY,
  evaluateProgression,
  getMaxCaAndExam,
} from "@/lib/grading";

describe("University Grading Engine (100-Point: CA /30 + Exam /70, 4.0 GPA)", () => {
  it("computes default max CA (30) and Exam (70) for 30/70 split", () => {
    expect(getMaxCaAndExam(DEFAULT_GRADING_POLICY)).toEqual({
      maxCa: 30,
      maxExam: 70,
    });
  });

  it("grades a passing A student correctly (25 CA + 60 Exam = 85/100)", () => {
    const res = calculateCourseGrade(25, 60);
    expect(res.totalScore).toBe(85);
    expect(res.letterGrade).toBe("A");
    expect(res.gradePoint).toBe(4.0);
    expect(res.isPassed).toBe(true);
  });

  it("grades a failing student correctly (12 CA + 30 Exam = 42/100)", () => {
    const res = calculateCourseGrade(12, 30);
    expect(res.totalScore).toBe(42);
    expect(res.letterGrade).toBe("F");
    expect(res.gradePoint).toBe(0);
    expect(res.isPassed).toBe(false);
  });

  it("rejects out-of-bounds CA or Exam scores", () => {
    expect(() => calculateCourseGrade(31, 50)).toThrow();
    expect(() => calculateCourseGrade(20, 71)).toThrow();
    expect(() => calculateCourseGrade(-1, 50)).toThrow();
  });

  it("calculates credit-weighted semester GPA", () => {
    const gpa = calculateSemesterGpa([
      { courseId: "c1", creditUnits: 6, gradePoint: 4.0, totalScore: 17, isPassed: true },
      { courseId: "c2", creditUnits: 3, gradePoint: 2.0, totalScore: 10, isPassed: true },
      { courseId: "c3", creditUnits: 3, gradePoint: 0.0, totalScore: 8, isPassed: false },
    ]);
    // (6*4 + 3*2 + 3*0) / 12 = 30 / 12 = 2.5
    expect(gpa.creditsAttempted).toBe(12);
    expect(gpa.creditsEarned).toBe(9);
    expect(gpa.semesterGpa).toBe(2.5);
  });

  it("replaces failed attempt with passing repeat attempt in CGPA while keeping best score", () => {
    const cgpa = calculateCgpa([
      // First attempt failed CSC101
      { courseId: "csc101", creditUnits: 6, gradePoint: 0.0, totalScore: 7, isPassed: false },
      // Passed CSC103
      { courseId: "csc103", creditUnits: 6, gradePoint: 3.0, totalScore: 13, isPassed: true },
      // Repeated CSC101 and passed with B+ (3.5)
      { courseId: "csc101", creditUnits: 6, gradePoint: 3.5, totalScore: 14.5, isPassed: true },
    ]);
    // (6*3.5 + 6*3.0) / 12 = 3.25
    expect(cgpa.creditsAttempted).toBe(12);
    expect(cgpa.creditsEarned).toBe(12);
    expect(cgpa.cgpa).toBe(3.25);
    expect(cgpa.failedCourseIds).toEqual([]);
  });

  it("evaluates academic progression decisions accurately", () => {
    expect(
      evaluateProgression({
        cgpa: 3.1,
        creditsEarned: 54,
        creditsAttempted: 60,
        minCreditsToGraduate: 180,
        hasNextLevel: true,
      })
    ).toBe("PROMOTED");

    expect(
      evaluateProgression({
        cgpa: 1.75,
        creditsEarned: 36,
        creditsAttempted: 60,
        minCreditsToGraduate: 180,
        hasNextLevel: true,
      })
    ).toBe("PROBATION");

    expect(
      evaluateProgression({
        cgpa: 1.1,
        creditsEarned: 18,
        creditsAttempted: 60,
        minCreditsToGraduate: 180,
        hasNextLevel: true,
      })
    ).toBe("REPEAT_LEVEL");

    expect(
      evaluateProgression({
        cgpa: 3.4,
        creditsEarned: 186,
        creditsAttempted: 192,
        minCreditsToGraduate: 180,
        hasNextLevel: false,
      })
    ).toBe("GRADUATED");
  });
});
