"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { AcademicStatus, AdminPermission, UserSex } from "@prisma/client";
import { Check, KeyRound, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormDialog, DeleteActionButton } from "@/components/EntityFormDialog";
import {
  saveLecturer,
  deleteLecturer,
  updateStudent,
  deleteStudent,
  updateAdminPermissions,
  resetUserPassword,
} from "@/lib/actions/people";
import {
  createAdmission,
  approveAdmission,
  rejectAdmission,
} from "@/lib/actions/admissions";

export function CreateLecturerButton({
  departments,
}: {
  departments: { id: string; code: string; name: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Add Lecturer"
      title="Create Lecturer Account"
      description="Creates both a Clerk login account (LECTURER role) and university staff profile."
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveLecturer({
              username: String(fd.get("username") || ""),
              password: String(fd.get("password") || ""),
              staffId: String(fd.get("staffId") || ""),
              firstName: String(fd.get("firstName") || ""),
              lastName: String(fd.get("lastName") || ""),
              email: String(fd.get("email") || ""),
              phone: String(fd.get("phone") || ""),
              sex: String(fd.get("sex") || "MALE") as UserSex,
              title: String(fd.get("title") || "Dr."),
              specialization: String(fd.get("specialization") || ""),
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" defaultValue="Dr." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" name="firstName" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" name="lastName" required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="staffId">Staff ID</Label>
              <Input id="staffId" name="staffId" placeholder="HIPE-LEC-003" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username (min 4 chars, no dots)</Label>
              <Input id="username" name="username" minLength={4} placeholder="dr_john_doe" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Initial Password</Label>
              <Input id="password" name="password" type="password" defaultValue="Hipe@2026" />
            </div>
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
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sex">Sex</Label>
              <select
                id="sex"
                name="sex"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" placeholder="+237 6..." />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="specialization">Specialization</Label>
            <Input id="specialization" name="specialization" placeholder="Artificial Intelligence" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Create Lecturer</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteLecturerBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteLecturer(id)} />;
}

export function DeleteStudentBtn({
  id,
  studentName,
  redirectTo,
}: {
  id: string;
  studentName?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      disabled={loading}
      title={studentName ? `Delete ${studentName}` : "Delete Student"}
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      onClick={async () => {
        const label = studentName ? `"${studentName}"` : "this student";
        if (
          !confirm(
            `Are you sure you want to delete ${label}? This permanently removes their account, registrations, results, and fee records.`
          )
        ) {
          return;
        }
        setLoading(true);
        const res = await deleteStudent(id);
        setLoading(false);
        if (res.success) {
          toast.success(res.message || "Student deleted.");
          if (redirectTo) {
            router.push(redirectTo);
          }
          router.refresh();
        } else {
          toast.error(res.error);
        }
      }}
    >
      <Trash2 className="h-3.5 w-3.5" />
      {redirectTo ? "Delete" : null}
    </Button>
  );
}

export function EditLecturerButton({
  lecturer,
  departments,
  label,
}: {
  lecturer: {
    id: string;
    username: string;
    staffId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    address: string | null;
    sex: UserSex;
    title: string | null;
    specialization: string | null;
    departmentId: string;
  };
  departments: { id: string; code: string; name: string }[];
  label?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" title="Edit Lecturer">
          <Pencil className="h-3.5 w-3.5" />
          {label ?? "Edit"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Lecturer</DialogTitle>
          <DialogDescription>
            Edit staff details for {lecturer.firstName} {lecturer.lastName}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveLecturer({
              id: lecturer.id,
              username: lecturer.username,
              staffId: String(fd.get("staffId") || ""),
              firstName: String(fd.get("firstName") || ""),
              lastName: String(fd.get("lastName") || ""),
              email: String(fd.get("email") || ""),
              phone: String(fd.get("phone") || ""),
              address: String(fd.get("address") || ""),
              sex: String(fd.get("sex") || lecturer.sex) as UserSex,
              title: String(fd.get("title") || ""),
              specialization: String(fd.get("specialization") || ""),
              departmentId: String(fd.get("departmentId") || ""),
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              setOpen(false);
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Title</Label>
              <Input id="edit-title" name="title" defaultValue={lecturer.title ?? "Dr."} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-firstName">First Name</Label>
              <Input id="edit-firstName" name="firstName" defaultValue={lecturer.firstName} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-lastName">Last Name</Label>
              <Input id="edit-lastName" name="lastName" defaultValue={lecturer.lastName} required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-staffId">Staff ID</Label>
              <Input id="edit-staffId" name="staffId" defaultValue={lecturer.staffId} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-email">Email</Label>
              <Input id="edit-email" name="email" type="email" defaultValue={lecturer.email} required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-departmentId">Department</Label>
              <select
                id="edit-departmentId"
                name="departmentId"
                defaultValue={lecturer.departmentId}
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-sex">Sex</Label>
              <select
                id="edit-sex"
                name="sex"
                defaultValue={lecturer.sex}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-phone">Phone</Label>
              <Input id="edit-phone" name="phone" defaultValue={lecturer.phone ?? ""} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-specialization">Specialization</Label>
              <Input id="edit-specialization" name="specialization" defaultValue={lecturer.specialization ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-address">Address</Label>
              <Input id="edit-address" name="address" defaultValue={lecturer.address ?? ""} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditStudentButton({
  student,
  programmes,
  levels,
  label,
}: {
  student: {
    id: string;
    matricule: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    address: string | null;
    programmeId: string;
    currentLevelId: string;
    academicStatus: AcademicStatus;
  };
  programmes: { id: string; code: string; name: string }[];
  levels: { id: string; name: string }[];
  label?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" title="Edit Student">
          <Pencil className="h-3.5 w-3.5" />
          {label ?? "Edit"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Student</DialogTitle>
          <DialogDescription>
            Edit academic and contact details for {student.firstName} {student.lastName}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await updateStudent({
              id: student.id,
              matricule: String(fd.get("matricule") || ""),
              firstName: String(fd.get("firstName") || ""),
              lastName: String(fd.get("lastName") || ""),
              email: String(fd.get("email") || ""),
              phone: String(fd.get("phone") || ""),
              address: String(fd.get("address") || ""),
              programmeId: String(fd.get("programmeId") || ""),
              currentLevelId: String(fd.get("currentLevelId") || ""),
              academicStatus: String(fd.get("academicStatus") || student.academicStatus) as AcademicStatus,
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              setOpen(false);
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stu-firstName">First Name</Label>
              <Input id="stu-firstName" name="firstName" defaultValue={student.firstName} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-lastName">Last Name</Label>
              <Input id="stu-lastName" name="lastName" defaultValue={student.lastName} required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stu-matricule">Matricule</Label>
              <Input id="stu-matricule" name="matricule" defaultValue={student.matricule} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-email">Email</Label>
              <Input id="stu-email" name="email" type="email" defaultValue={student.email} required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="stu-programmeId">Programme</Label>
              <select
                id="stu-programmeId"
                name="programmeId"
                defaultValue={student.programmeId}
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-levelId">Level</Label>
              <select
                id="stu-levelId"
                name="currentLevelId"
                defaultValue={student.currentLevelId}
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-status">Academic Status</Label>
              <select
                id="stu-status"
                name="academicStatus"
                defaultValue={student.academicStatus}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {Object.values(AcademicStatus).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stu-phone">Phone</Label>
              <Input id="stu-phone" name="phone" defaultValue={student.phone ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-address">Address</Label>
              <Input id="stu-address" name="address" defaultValue={student.address ?? ""} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CreateAdmissionButton({
  programmes,
  levels,
  years,
}: {
  programmes: { id: string; code: string; name: string }[];
  levels: { id: string; name: string }[];
  years: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="New Admission"
      title="Record Student Admission"
      description="Create an applicant admission record. Approving it auto-generates their matriculation number, Clerk account, and fee account."
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await createAdmission({
              firstName: String(fd.get("firstName") || ""),
              lastName: String(fd.get("lastName") || ""),
              email: String(fd.get("email") || ""),
              phone: String(fd.get("phone") || ""),
              address: String(fd.get("address") || ""),
              sex: String(fd.get("sex") || "FEMALE") as UserSex,
              dob: new Date(String(fd.get("dob"))),
              programmeId: String(fd.get("programmeId") || ""),
              levelId: String(fd.get("levelId") || ""),
              academicYearId: String(fd.get("academicYearId") || ""),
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" name="firstName" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" name="lastName" required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" placeholder="+237 6..." />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dob">Date of Birth</Label>
              <Input id="dob" name="dob" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sex">Sex</Label>
              <select
                id="sex"
                name="sex"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="programmeId">Programme</Label>
              <select
                id="programmeId"
                name="programmeId"
                required
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="levelId">Entry Level</Label>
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
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Save Admission</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function AdmissionReviewButtons({ admissionId }: { admissionId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <div className="flex items-center justify-end gap-1.5">
      <Button
        size="sm"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          const res = await approveAdmission({ admissionId });
          setLoading(false);
          if (res.success) {
            toast.success(res.message);
            router.refresh();
          } else toast.error(res.error);
        }}
      >
        <Check className="h-3.5 w-3.5" />
        Admit
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          const res = await rejectAdmission(admissionId);
          setLoading(false);
          if (res.success) {
            toast.success(res.message);
            router.refresh();
          } else toast.error(res.error);
        }}
      >
        <X className="h-3.5 w-3.5" />
        Reject
      </Button>
    </div>
  );
}

export function ResetPasswordButton({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <KeyRound className="h-3.5 w-3.5" />
          Reset Password
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Reset Password</DialogTitle>
          <DialogDescription>
            Set a new login password for {userName}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const res = await resetUserPassword({
              userId,
              newPassword: password,
            });
            setLoading(false);
            if (res.success) {
              toast.success(res.message);
              setPassword("");
              setOpen(false);
            } else {
              toast.error(res.error);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="admin-new-pass">New Password (min 8 chars)</Label>
            <Input
              id="admin-new-pass"
              type="text"
              minLength={8}
              required
              placeholder="e.g. Hipe@2026"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Resetting..." : "Update Password"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminPermissionEditor({
  adminProfileId,
  initialSuper,
  initialPermissions,
}: {
  adminProfileId: string;
  initialSuper: boolean;
  initialPermissions: AdminPermission[];
}) {
  const router = useRouter();
  const [isSuper, setIsSuper] = React.useState(initialSuper);
  const [perms, setPerms] = React.useState<AdminPermission[]>(initialPermissions);
  const [saving, setSaving] = React.useState(false);

  const toggle = (p: AdminPermission) => {
    setPerms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={isSuper}
          onChange={(e) => setIsSuper(e.target.checked)}
        />
        Super Admin (Full access to all modules)
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.values(AdminPermission).map((p) => (
          <label key={p} className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              disabled={isSuper}
              checked={isSuper || perms.includes(p)}
              onChange={() => toggle(p)}
            />
            <span>{p.replace(/_/g, " ")}</span>
          </label>
        ))}
      </div>
      <Button
        size="sm"
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          const res = await updateAdminPermissions({
            adminProfileId,
            isSuperAdmin: isSuper,
            permissions: perms,
          });
          setSaving(false);
          if (res.success) {
            toast.success(res.message);
            router.refresh();
          } else toast.error(res.error);
        }}
      >
        {saving ? "Saving..." : "Save Permissions"}
      </Button>
    </div>
  );
}
