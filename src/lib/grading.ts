export interface GradeBoundaryInput {
  letter: string;
  minScore: number;
  maxScore: number;
  gradePoint: number;
  remark: string;
}

export interface GradingPolicyInput {
  maxMark: number; // default 20
  caWeight: number; // default 30 (%)
  examWeight: number; // default 70 (%)
  passMark: number; // default 10
  gpaScale: number; // default 4.0
  probationGpaThreshold: number; // default 2.0
  boundaries: GradeBoundaryInput[];
}

export interface ComputedCourseGrade {
  caScore: number;
  examScore: number;
  totalScore: number;
  letterGrade: string;
  gradePoint: number;
  isPassed: boolean;
  remark: string;
}

export interface CourseResultInput {
  courseId: string;
  creditUnits: number;
  gradePoint: number;
  totalScore: number;
  isPassed: boolean;
  semesterOrder?: number;
}

export const DEFAULT_GRADING_POLICY: GradingPolicyInput = {
  maxMark: 100,
  caWeight: 30,
  examWeight: 70,
  passMark: 50,
  gpaScale: 4.0,
  probationGpaThreshold: 2.0,
  boundaries: [
    { letter: "A", minScore: 80, maxScore: 100, gradePoint: 4.0, remark: "Excellent" },
    { letter: "B+", minScore: 70, maxScore: 79.99, gradePoint: 3.5, remark: "Very Good" },
    { letter: "B", minScore: 60, maxScore: 69.99, gradePoint: 3.0, remark: "Good" },
    { letter: "C+", minScore: 55, maxScore: 59.99, gradePoint: 2.5, remark: "Fair" },
    { letter: "C", minScore: 50, maxScore: 54.99, gradePoint: 2.0, remark: "Pass" },
    { letter: "F", minScore: 0, maxScore: 49.99, gradePoint: 0.0, remark: "Fail" },
  ],
};

export function getMaxCaAndExam(policy: Pick<GradingPolicyInput, "maxMark" | "caWeight" | "examWeight">) {
  const maxCa = Number(((policy.maxMark * policy.caWeight) / 100).toFixed(2));
  const maxExam = Number(((policy.maxMark * policy.examWeight) / 100).toFixed(2));
  return { maxCa, maxExam };
}

export function calculateCourseGrade(
  caScore: number,
  examScore: number,
  policy: GradingPolicyInput = DEFAULT_GRADING_POLICY
): ComputedCourseGrade {
  const { maxCa, maxExam } = getMaxCaAndExam(policy);

  if (caScore < 0 || caScore > maxCa + 0.001) {
    throw new Error(`CA score must be between 0 and ${maxCa}`);
  }
  if (examScore < 0 || examScore > maxExam + 0.001) {
    throw new Error(`Exam score must be between 0 and ${maxExam}`);
  }

  const totalScore = Math.min(
    policy.maxMark,
    Number((caScore + examScore).toFixed(2))
  );

  // Sort boundaries descending by minScore so highest matching band wins cleanly
  const sorted = [...policy.boundaries].sort((a, b) => b.minScore - a.minScore);
  const matched =
    sorted.find((b) => totalScore >= b.minScore && totalScore <= b.maxScore + 0.01) ??
    sorted[sorted.length - 1] ?? {
      letter: "F",
      gradePoint: 0,
      remark: "Fail",
    };

  const isPassed = totalScore >= policy.passMark;

  return {
    caScore: Number(caScore.toFixed(2)),
    examScore: Number(examScore.toFixed(2)),
    totalScore,
    letterGrade: matched.letter,
    gradePoint: Number(matched.gradePoint.toFixed(2)),
    isPassed,
    remark: matched.remark,
  };
}

export function calculateSemesterGpa(results: CourseResultInput[]): {
  creditsAttempted: number;
  creditsEarned: number;
  semesterGpa: number;
} {
  let creditsAttempted = 0;
  let creditsEarned = 0;
  let weightedPoints = 0;

  for (const r of results) {
    creditsAttempted += r.creditUnits;
    if (r.isPassed) {
      creditsEarned += r.creditUnits;
    }
    weightedPoints += r.gradePoint * r.creditUnits;
  }

  const semesterGpa =
    creditsAttempted > 0
      ? Number((weightedPoints / creditsAttempted).toFixed(2))
      : 0;

  return { creditsAttempted, creditsEarned, semesterGpa };
}

/**
 * CGPA with repeat-course replacement:
 * All attempts remain on transcript history, but for CGPA and earned credits
 * only the best passing attempt (or highest attempt if still failed) per courseId counts.
 */
export function calculateCgpa(allPublishedResults: CourseResultInput[]): {
  creditsAttempted: number;
  creditsEarned: number;
  cgpa: number;
  failedCourseIds: string[];
} {
  const bestByCourse = new Map<string, CourseResultInput>();

  for (const r of allPublishedResults) {
    const existing = bestByCourse.get(r.courseId);
    if (!existing) {
      bestByCourse.set(r.courseId, r);
      continue;
    }
    // Prefer passing over failing; if both pass or both fail, prefer higher gradePoint / totalScore
    const better =
      (r.isPassed && !existing.isPassed) ||
      (r.isPassed === existing.isPassed &&
        (r.gradePoint > existing.gradePoint ||
          (r.gradePoint === existing.gradePoint && r.totalScore >= existing.totalScore)));
    if (better) {
      bestByCourse.set(r.courseId, r);
    }
  }

  let creditsAttempted = 0;
  let creditsEarned = 0;
  let weightedPoints = 0;
  const failedCourseIds: string[] = [];

  for (const [courseId, r] of Array.from(bestByCourse.entries())) {
    creditsAttempted += r.creditUnits;
    if (r.isPassed) {
      creditsEarned += r.creditUnits;
    } else {
      failedCourseIds.push(courseId);
    }
    weightedPoints += r.gradePoint * r.creditUnits;
  }

  const cgpa =
    creditsAttempted > 0
      ? Number((weightedPoints / creditsAttempted).toFixed(2))
      : 0;

  return { creditsAttempted, creditsEarned, cgpa, failedCourseIds };
}

export type ProgressionOutcome =
  | "PROMOTED"
  | "PROBATION"
  | "REPEAT_LEVEL"
  | "GRADUATED";

export function evaluateProgression(params: {
  cgpa: number;
  creditsEarned: number;
  minCreditsToGraduate: number;
  hasNextLevel: boolean;
  probationThreshold?: number;
  minCreditsRatioToPromote?: number;
  creditsAttempted: number;
}): ProgressionOutcome {
  const probationThreshold = params.probationThreshold ?? 2.0;
  const minRatio = params.minCreditsRatioToPromote ?? 0.5;
  const passRatio =
    params.creditsAttempted > 0
      ? params.creditsEarned / params.creditsAttempted
      : 0;

  if (
    !params.hasNextLevel &&
    params.creditsEarned >= params.minCreditsToGraduate &&
    params.cgpa >= probationThreshold
  ) {
    return "GRADUATED";
  }

  if (params.cgpa < probationThreshold * 0.75 || passRatio < minRatio) {
    return "REPEAT_LEVEL";
  }

  if (params.cgpa < probationThreshold) {
    return "PROBATION";
  }

  return "PROMOTED";
}
