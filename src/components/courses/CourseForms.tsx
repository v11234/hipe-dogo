"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { CourseType, SemesterType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, DeleteActionButton } from "@/components/EntityFormDialog";
import {
  saveCourse,
  deleteCourse,
  createCourseAllocation,
  deleteCourseAllocation,
} from "@/lib/actions/courses";

export function CreateCourseButton({
  departments,
  programmes,
  levels,
  existingCourses,
}: {
  departments: { id: string; code: string; name: string }[];
  programmes: { id: string; code: string; name: string }[];
  levels: { id: string; code: string; name: string }[];
  existingCourses: { id: string; code: string; title: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Add Course"
      title="Create University Course"
      description="Define course code, credit units, compulsory/elective type, and prerequisites."
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const prereqIds = fd.getAll("prerequisiteIds").map(String).filter(Boolean);
            const res = await saveCourse({
              code: String(fd.get("code") || ""),
              title: String(fd.get("title") || ""),
              description: String(fd.get("description") || ""),
              creditUnits: Number(fd.get("creditUnits") || 3),
              courseType: String(fd.get("courseType") || "COMPULSORY") as CourseType,
              departmentId: String(fd.get("departmentId") || ""),
              programmeId: String(fd.get("programmeId") || "") || null,
              levelId: String(fd.get("levelId") || ""),
              semesterType: String(fd.get("semesterType") || "FIRST") as SemesterType,
              prerequisiteIds: prereqIds,
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="code">Course Code</Label>
              <Input id="code" name="code" placeholder="CSC301" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="creditUnits">Credit Units</Label>
              <Input id="creditUnits" name="creditUnits" type="number" min={1} max={30} defaultValue={6} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="courseType">Type</Label>
              <select
                id="courseType"
                name="courseType"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="COMPULSORY">Compulsory</option>
                <option value="ELECTIVE">Elective</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title">Course Title</Label>
            <Input id="title" name="title" placeholder="Operating Systems" required />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="departmentId">Department</Label>
              <select
                id="departmentId"
                name="departmentId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select department...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="programmeId">Programme (Optional)</Label>
              <select
                id="programmeId"
                name="programmeId"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Shared across programmes</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="levelId">Academic Level</Label>
              <select
                id="levelId"
                name="levelId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="semesterType">Semester</Label>
              <select
                id="semesterType"
                name="semesterType"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="FIRST">First Semester</option>
                <option value="SECOND">Second Semester</option>
                <option value="RESIT">Resit</option>
              </select>
            </div>
          </div>

          {existingCourses.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="prerequisiteIds">Prerequisites (Hold Ctrl/Cmd to multi-select)</Label>
              <select
                id="prerequisiteIds"
                name="prerequisiteIds"
                multiple
                className="flex min-h-[84px] w-full rounded-md border border-input bg-background p-2 text-sm"
              >
                {existingCourses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Course"}
            </Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteCourseBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteCourse(id)} />;
}

export function AllocateCourseButton({
  courses,
  lecturers,
  semesters,
}: {
  courses: { id: string; code: string; title: string }[];
  lecturers: { id: string; staffId: string; firstName: string; lastName: string }[];
  semesters: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Allocate Course"
      title="Assign Lecturer to Course"
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await createCourseAllocation({
              courseId: String(fd.get("courseId") || ""),
              lecturerId: String(fd.get("lecturerId") || ""),
              semesterId: String(fd.get("semesterId") || ""),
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
          <div className="space-y-1.5">
            <Label htmlFor="lecturerId">Lecturer</Label>
            <select
              id="lecturerId"
              name="lecturerId"
              required
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {lecturers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.staffId} — {l.firstName} {l.lastName}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Assign Lecturer</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteAllocationBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteCourseAllocation(id)} />;
}
