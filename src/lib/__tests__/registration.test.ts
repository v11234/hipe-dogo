import { describe, expect, it } from "vitest";
import { validateCourseRegistration } from "@/lib/registration";

describe("Course Registration Validation Engine", () => {
  const baseCourse = {
    id: "csc201",
    code: "CSC201",
    title: "Data Structures",
    creditUnits: 6,
    prerequisiteIds: ["csc101"],
  };

  it("allows registration when window is open, prereqs met, and within credit cap", () => {
    const res = validateCourseRegistration({
      registrationOpen: true,
      minCredits: 12,
      maxCredits: 30,
      existingRegisteredCredits: 12,
      alreadyRegisteredCourseIds: ["csc203"],
      passedCourseIds: ["csc101"],
      failedCourseIds: [],
      requireFeeClearance: false,
      outstandingBalance: 200000,
      course: baseCourse,
    });
    expect(res.allowed).toBe(true);
    expect(res.isCarryover).toBe(false);
    expect(res.reasons).toEqual([]);
  });

  it("blocks registration when prerequisites are missing", () => {
    const res = validateCourseRegistration({
      registrationOpen: true,
      minCredits: 12,
      maxCredits: 30,
      existingRegisteredCredits: 6,
      alreadyRegisteredCourseIds: [],
      passedCourseIds: [],
      failedCourseIds: [],
      requireFeeClearance: false,
      outstandingBalance: 0,
      course: baseCourse,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons[0]).toContain("Missing prerequisite");
  });

  it("blocks registration when fee clearance is enforced and balance > 0", () => {
    const res = validateCourseRegistration({
      registrationOpen: true,
      minCredits: 12,
      maxCredits: 30,
      existingRegisteredCredits: 6,
      alreadyRegisteredCourseIds: [],
      passedCourseIds: ["csc101"],
      failedCourseIds: [],
      requireFeeClearance: true,
      outstandingBalance: 150000,
      course: baseCourse,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons[0]).toContain("Financial hold");
  });

  it("blocks registration when credit cap would be exceeded", () => {
    const res = validateCourseRegistration({
      registrationOpen: true,
      minCredits: 12,
      maxCredits: 30,
      existingRegisteredCredits: 26,
      alreadyRegisteredCourseIds: [],
      passedCourseIds: ["csc101"],
      failedCourseIds: [],
      requireFeeClearance: false,
      outstandingBalance: 0,
      course: baseCourse,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons[0]).toContain("Credit limit exceeded");
  });

  it("flags failed course as carryover when re-registering", () => {
    const res = validateCourseRegistration({
      registrationOpen: true,
      minCredits: 12,
      maxCredits: 30,
      existingRegisteredCredits: 6,
      alreadyRegisteredCourseIds: [],
      passedCourseIds: ["csc101"],
      failedCourseIds: ["csc201"],
      requireFeeClearance: false,
      outstandingBalance: 0,
      course: baseCourse,
    });
    expect(res.allowed).toBe(true);
    expect(res.isCarryover).toBe(true);
  });
});
