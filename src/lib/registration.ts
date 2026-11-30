export interface CourseCandidate {
  id: string;
  code: string;
  title: string;
  creditUnits: number;
  prerequisiteIds: string[];
}

export interface RegistrationValidationInput {
  registrationOpen: boolean;
  minCredits: number;
  maxCredits: number;
  existingRegisteredCredits: number;
  alreadyRegisteredCourseIds: string[];
  passedCourseIds: string[];
  failedCourseIds: string[];
  requireFeeClearance: boolean;
  outstandingBalance: number;
  course: CourseCandidate;
}

export interface RegistrationValidationResult {
  allowed: boolean;
  isCarryover: boolean;
  reasons: string[];
}

export function validateCourseRegistration(
  input: RegistrationValidationInput
): RegistrationValidationResult {
  const reasons: string[] = [];

  if (!input.registrationOpen) {
    reasons.push("Course registration is currently closed for this semester.");
  }

  if (input.requireFeeClearance && input.outstandingBalance > 0) {
    reasons.push(
      `Financial hold: please clear your outstanding balance (${input.outstandingBalance} XAF) before registering.`
    );
  }

  if (input.alreadyRegisteredCourseIds.includes(input.course.id)) {
    reasons.push(`You are already registered for ${input.course.code}.`);
  }

  if (input.passedCourseIds.includes(input.course.id)) {
    reasons.push(`You have already passed ${input.course.code}.`);
  }

  const missingPrereqs = input.course.prerequisiteIds.filter(
    (pid) => !input.passedCourseIds.includes(pid)
  );
  if (missingPrereqs.length > 0) {
    reasons.push(
      `Missing prerequisite(s) for ${input.course.code}. You must pass all prerequisites first.`
    );
  }

  const projectedCredits =
    input.existingRegisteredCredits + input.course.creditUnits;
  if (projectedCredits > input.maxCredits) {
    reasons.push(
      `Credit limit exceeded: adding ${input.course.code} (${input.course.creditUnits} credits) reaches ${projectedCredits}/${input.maxCredits} max credits.`
    );
  }

  const isCarryover = input.failedCourseIds.includes(input.course.id);

  return {
    allowed: reasons.length === 0,
    isCarryover,
    reasons,
  };
}
