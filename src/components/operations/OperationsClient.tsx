"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { AttendanceStatus, DayOfWeek } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, DeleteActionButton } from "@/components/EntityFormDialog";
import {
  registerForCourse,
  dropCourseRegistration,
} from "@/lib/actions/registration";
import {
  createClassTimetable,
  deleteClassTimetable,
  createExamTimetable,
  deleteExamTimetable,
  recordAttendanceSession,
  createLearningMaterial,
  deleteLearningMaterial,
  createAssignment,
  submitAssignment,
  gradeAssignmentSubmission,
} from "@/lib/actions/operations";

export function RegisterCourseBtn({
  courseId,
  semesterId,
}: {
  courseId: string;
  semesterId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <Button
      size="sm"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        const res = await registerForCourse({ courseId, semesterId });
        setLoading(false);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else toast.error(res.error);
      }}
    >
      {loading ? "Registering..." : "Register"}
    </Button>
  );
}

export function DropCourseBtn({ registrationId }: { registrationId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={loading}
      onClick={async () => {
        if (!window.confirm("Drop this course?")) return;
        setLoading(true);
        const res = await dropCourseRegistration(registrationId);
        setLoading(false);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else toast.error(res.error);
      }}
    >
      Drop
    </Button>
  );
}

export function CreateClassTimetableButton({
  allocations,
}: {
  allocations: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Schedule Lecture" title="Add Class Timetable Slot">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await createClassTimetable({
              courseAllocationId: String(fd.get("courseAllocationId")),
              dayOfWeek: String(fd.get("dayOfWeek")) as DayOfWeek,
              startTime: String(fd.get("startTime")),
              endTime: String(fd.get("endTime")),
              venue: String(fd.get("venue")),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="courseAllocationId">Course &amp; Lecturer</Label>
            <select
              id="courseAllocationId"
              name="courseAllocationId"
              required
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {allocations.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="dayOfWeek">Day</Label>
              <select
                id="dayOfWeek"
                name="dayOfWeek"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {Object.values(DayOfWeek).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="startTime">Start</Label>
              <Input id="startTime" name="startTime" type="time" defaultValue="08:00" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endTime">End</Label>
              <Input id="endTime" name="endTime" type="time" defaultValue="10:00" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="venue">Venue / Hall</Label>
            <Input id="venue" name="venue" placeholder="Amphi 300" required />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Save Slot</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteClassSlotBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteClassTimetable(id)} />;
}

export function CreateExamTimetableButton({
  courses,
  semesters,
}: {
  courses: { id: string; code: string; title: string }[];
  semesters: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Schedule Exam" title="Add Examination Timetable Slot">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await createExamTimetable({
              courseId: String(fd.get("courseId")),
              semesterId: String(fd.get("semesterId")),
              examDate: new Date(String(fd.get("examDate"))),
              startTime: String(fd.get("startTime")),
              endTime: String(fd.get("endTime")),
              venue: String(fd.get("venue")),
              notes: String(fd.get("notes") || ""),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="semesterId">Semester</Label>
              <select
                id="semesterId"
                name="semesterId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="courseId">Course</Label>
              <select
                id="courseId"
                name="courseId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="examDate">Exam Date</Label>
              <Input id="examDate" name="examDate" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="startTime">Start</Label>
              <Input id="startTime" name="startTime" type="time" defaultValue="09:00" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endTime">End</Label>
              <Input id="endTime" name="endTime" type="time" defaultValue="12:00" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="venue">Exam Hall</Label>
            <Input id="venue" name="venue" placeholder="Main Exam Hall A" required />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Schedule Exam</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteExamSlotBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteExamTimetable(id)} />;
}

export function RecordAttendanceForm({
  courseAllocationId,
  students,
}: {
  courseAllocationId: string;
  students: { id: string; matricule: string; name: string }[];
}) {
  const router = useRouter();
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = React.useState("");
  const [statuses, setStatuses] = React.useState<Record<string, AttendanceStatus>>(
    () =>
      Object.fromEntries(students.map((s) => [s.id, AttendanceStatus.PRESENT]))
  );
  const [saving, setSaving] = React.useState(false);

  return (
    <form
      className="space-y-4 rounded-xl border bg-card p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const res = await recordAttendanceSession({
          courseAllocationId,
          date,
          topic,
          entries: students.map((s) => ({
            studentId: s.id,
            status: statuses[s.id] ?? AttendanceStatus.PRESENT,
          })),
        });
        setSaving(false);
        if (res.success) {
          toast.success(res.message);
          setTopic("");
          router.refresh();
        } else toast.error(res.error);
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Lecture Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Lecture Topic (Optional)</Label>
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Week 4 — Graphs & Trees"
          />
        </div>
      </div>

      <div className="divide-y rounded-lg border">
        {students.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div>
              <p className="text-sm font-medium">{s.name}</p>
              <p className="font-mono text-xs text-muted-foreground">{s.matricule}</p>
            </div>
            <select
              value={statuses[s.id] ?? AttendanceStatus.PRESENT}
              onChange={(e) =>
                setStatuses((prev) => ({
                  ...prev,
                  [s.id]: e.target.value as AttendanceStatus,
                }))
              }
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late</option>
              <option value="EXCUSED">Excused</option>
            </select>
          </div>
        ))}
      </div>

      <Button type="submit" disabled={saving || students.length === 0}>
        {saving ? "Saving Attendance..." : "Save Attendance Session"}
      </Button>
    </form>
  );
}

export function UploadMaterialButton({
  allocations,
}: {
  allocations: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Upload Material"
      title="Add Learning Material"
      description="Share lecture slides, PDF notes, or study documents with enrolled students."
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await createLearningMaterial({
              courseAllocationId: String(fd.get("courseAllocationId")),
              title: String(fd.get("title")),
              description: String(fd.get("description") || ""),
              fileUrl: String(fd.get("fileUrl")),
              fileType: String(fd.get("fileType") || "application/pdf"),
              fileSize: 0,
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="courseAllocationId">Course</Label>
            <select
              id="courseAllocationId"
              name="courseAllocationId"
              required
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {allocations.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="Lecture 01 — Course Syllabus (PDF)" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fileUrl">Document URL (Cloudinary / PDF Link)</Label>
            <Input id="fileUrl" name="fileUrl" type="url" placeholder="https://res.cloudinary.com/..." required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" placeholder="Optional notes for students" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Publish Material</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteMaterialBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteLearningMaterial(id)} />;
}

export function CreateAssignmentButton({
  allocations,
}: {
  allocations: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Create Assignment" title="New Course Assignment">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await createAssignment({
              courseAllocationId: String(fd.get("courseAllocationId")),
              title: String(fd.get("title")),
              description: String(fd.get("description") || ""),
              maxScore: Number(fd.get("maxScore") || 20),
              dueDate: new Date(String(fd.get("dueDate"))),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="courseAllocationId">Course</Label>
            <select
              id="courseAllocationId"
              name="courseAllocationId"
              required
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {allocations.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="title">Assignment Title</Label>
            <Input id="title" name="title" placeholder="Lab 1 — Linked List Implementation" required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="maxScore">Max Score</Label>
              <Input id="maxScore" name="maxScore" type="number" defaultValue={20} min={1} max={100} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dueDate">Due Date</Label>
              <Input id="dueDate" name="dueDate" type="date" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Instructions</Label>
            <Input id="description" name="description" placeholder="Submission requirements" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Create Assignment</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function SubmitAssignmentButton({ assignmentId }: { assignmentId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Submit Work" title="Submit Assignment">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await submitAssignment({
              assignmentId,
              fileUrl: String(fd.get("fileUrl") || ""),
              notes: String(fd.get("notes") || ""),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="fileUrl">Submission File URL (PDF / Document)</Label>
            <Input id="fileUrl" name="fileUrl" type="url" placeholder="https://res.cloudinary.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes / Answer Summary</Label>
            <Input id="notes" name="notes" placeholder="Optional comments for lecturer" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Submit</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function GradeSubmissionInline({
  submissionId,
  maxScore,
  initialScore,
  initialFeedback,
}: {
  submissionId: string;
  maxScore: number;
  initialScore?: number | null;
  initialFeedback?: string | null;
}) {
  const router = useRouter();
  const [score, setScore] = React.useState(initialScore?.toString() ?? "");
  const [feedback, setFeedback] = React.useState(initialFeedback ?? "");
  const [saving, setSaving] = React.useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="number"
        step="0.5"
        min={0}
        max={maxScore}
        value={score}
        onChange={(e) => setScore(e.target.value)}
        placeholder={`/${maxScore}`}
        className="h-8 w-20"
      />
      <Input
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        placeholder="Feedback"
        className="h-8 w-44"
      />
      <Button
        size="sm"
        disabled={saving || score === ""}
        onClick={async () => {
          setSaving(true);
          const res = await gradeAssignmentSubmission({
            submissionId,
            score: Number(score),
            feedback,
          });
          setSaving(false);
          if (res.success) {
            toast.success(res.message);
            router.refresh();
          } else toast.error(res.error);
        }}
      >
        Grade
      </Button>
    </div>
  );
}
