"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, DeleteActionButton } from "@/components/EntityFormDialog";
import {
  saveFaculty,
  deleteFaculty,
  saveDepartment,
  deleteDepartment,
  saveProgramme,
  deleteProgramme,
  saveAcademicLevel,
  deleteAcademicLevel,
  saveAcademicYear,
  saveSemester,
} from "@/lib/actions/academics";
import { SemesterType } from "@prisma/client";

export function CreateFacultyButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Add Faculty"
      title="Create Faculty"
      description="Add a new university faculty to the academic hierarchy."
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveFaculty({
              code: String(fd.get("code") || ""),
              name: String(fd.get("name") || ""),
              deanName: String(fd.get("deanName") || ""),
              description: String(fd.get("description") || ""),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="code">Faculty Code</Label>
              <Input id="code" name="code" placeholder="FSET" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deanName">Dean Name</Label>
              <Input id="deanName" name="deanName" placeholder="Prof. Emmanuel Ndongo" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Faculty Name</Label>
            <Input id="name" name="name" placeholder="Faculty of Science & Engineering" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" placeholder="Optional overview" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Faculty"}
            </Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteFacultyBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteFaculty(id)} />;
}

export function CreateDepartmentButton({
  faculties,
}: {
  faculties: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Add Department"
      title="Create Department"
      description="Create an academic department under a faculty."
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveDepartment({
              code: String(fd.get("code") || ""),
              name: String(fd.get("name") || ""),
              headName: String(fd.get("headName") || ""),
              facultyId: String(fd.get("facultyId") || ""),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="code">Department Code</Label>
              <Input id="code" name="code" placeholder="CSC" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="facultyId">Faculty</Label>
              <select
                id="facultyId"
                name="facultyId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select faculty...</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code} — {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Department Name</Label>
            <Input id="name" name="name" placeholder="Computer Science" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="headName">Department Coordinator / Head</Label>
            <Input id="headName" name="headName" placeholder="Dr. Samuel Tchoua" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Department"}
            </Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteDepartmentBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteDepartment(id)} />;
}

export function CreateProgrammeButton({
  departments,
}: {
  departments: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Add Programme"
      title="Create Academic Programme"
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveProgramme({
              code: String(fd.get("code") || ""),
              name: String(fd.get("name") || ""),
              degreeType: String(fd.get("degreeType") || "BSc"),
              durationYears: Number(fd.get("durationYears") || 3),
              minCreditsToGraduate: Number(fd.get("minCreditsToGraduate") || 180),
              departmentId: String(fd.get("departmentId") || ""),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="code">Programme Code</Label>
              <Input id="code" name="code" placeholder="BSC-CSC" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="degreeType">Degree Type</Label>
              <Input id="degreeType" name="degreeType" defaultValue="BSc" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Programme Name</Label>
            <Input id="name" name="name" placeholder="BSc Computer Science" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="departmentId">Department</Label>
              <select
                id="departmentId"
                name="departmentId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="durationYears">Duration (Years)</Label>
              <Input id="durationYears" name="durationYears" type="number" defaultValue={3} min={1} max={8} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="minCreditsToGraduate">Min Graduation Credits</Label>
              <Input id="minCreditsToGraduate" name="minCreditsToGraduate" type="number" defaultValue={180} min={30} required />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Programme"}
            </Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteProgrammeBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteProgramme(id)} />;
}

export function CreateLevelButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Add Level" title="Create Academic Level">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveAcademicLevel({
              code: String(fd.get("code") || ""),
              name: String(fd.get("name") || ""),
              order: Number(fd.get("order") || 1),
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
              <Label htmlFor="code">Code</Label>
              <Input id="code" name="code" placeholder="600" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">Display Name</Label>
              <Input id="name" name="name" placeholder="Level 600 (MSc)" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="order">Order</Label>
              <Input id="order" name="order" type="number" min={1} defaultValue={6} required />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Save Level</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteLevelBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteAcademicLevel(id)} />;
}

export function CreateAcademicYearButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Add Academic Year" title="Create Academic Year">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveAcademicYear({
              name: String(fd.get("name") || ""),
              startDate: new Date(String(fd.get("startDate"))),
              endDate: new Date(String(fd.get("endDate"))),
              isCurrent: fd.get("isCurrent") === "on",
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
            <Label htmlFor="name">Session Name</Label>
            <Input id="name" name="name" placeholder="2026/2027" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Start Date</Label>
              <Input id="startDate" name="startDate" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">End Date</Label>
              <Input id="endDate" name="endDate" type="date" required />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isCurrent" />
            Set as active academic year
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Save Year</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function CreateSemesterButton({
  years,
}: {
  years: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog triggerLabel="Add Semester" title="Create Semester">
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveSemester({
              academicYearId: String(fd.get("academicYearId") || ""),
              name: String(fd.get("name") || ""),
              type: String(fd.get("type") || "FIRST") as SemesterType,
              startDate: new Date(String(fd.get("startDate"))),
              endDate: new Date(String(fd.get("endDate"))),
              isCurrent: fd.get("isCurrent") === "on",
              registrationOpen: fd.get("registrationOpen") === "on",
              minCredits: Number(fd.get("minCredits") || 12),
              maxCredits: Number(fd.get("maxCredits") || 30),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="academicYearId">Academic Year</Label>
              <select
                id="academicYearId"
                name="academicYearId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>{y.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="type">Semester Type</Label>
              <select
                id="type"
                name="type"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="FIRST">First Semester</option>
                <option value="SECOND">Second Semester</option>
                <option value="RESIT">Resit Session</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Semester Display Name</Label>
            <Input id="name" name="name" placeholder="First Semester 2026/2027" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Start Date</Label>
              <Input id="startDate" name="startDate" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">End Date</Label>
              <Input id="endDate" name="endDate" type="date" required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="minCredits">Min Credits</Label>
              <Input id="minCredits" name="minCredits" type="number" defaultValue={12} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxCredits">Max Credits</Label>
              <Input id="maxCredits" name="maxCredits" type="number" defaultValue={30} required />
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="isCurrent" />
              Active Semester
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="registrationOpen" defaultChecked />
              Registration Open
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Save Semester</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}
