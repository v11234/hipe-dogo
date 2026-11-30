"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Role } from "@prisma/client";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, DeleteActionButton } from "@/components/EntityFormDialog";
import {
  createAnnouncement,
  deleteAnnouncement,
  markAllNotificationsRead,
  saveSystemSetting,
} from "@/lib/actions/system";
import { updateOwnProfile } from "@/lib/actions/people";

export function CreateAnnouncementButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="New Announcement"
      title="Publish University Announcement"
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const rawRole = String(fd.get("targetRole") || "");
            const res = await createAnnouncement({
              title: String(fd.get("title")),
              content: String(fd.get("content")),
              targetRole: rawRole ? (rawRole as Role) : null,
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
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="targetRole">Target Audience</Label>
            <select
              id="targetRole"
              name="targetRole"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">All Users (University-wide)</option>
              <option value="STUDENT">Students Only</option>
              <option value="LECTURER">Lecturers Only</option>
              <option value="ADMIN">Administrators Only</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="content">Message</Label>
            <textarea
              id="content"
              name="content"
              rows={4}
              required
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Publish</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteAnnouncementBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteAnnouncement(id)} />;
}

export function MarkAllReadButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        const res = await markAllNotificationsRead();
        setLoading(false);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        }
      }}
    >
      <CheckCheck className="h-4 w-4" />
      Mark All Read
    </Button>
  );
}

export function SystemSettingsForm({
  initialUniName,
  initialMatriculePattern,
  initialFeeHold,
}: {
  initialUniName: string;
  initialMatriculePattern: string;
  initialFeeHold: boolean;
}) {
  const router = useRouter();
  const [uniName, setUniName] = React.useState(initialUniName);
  const [pattern, setPattern] = React.useState(initialMatriculePattern);
  const [feeHold, setFeeHold] = React.useState(initialFeeHold);
  const [saving, setSaving] = React.useState(false);

  return (
    <form
      className="space-y-5 rounded-xl border bg-card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r1 = await saveSystemSetting({
          key: "university_profile",
          value: { name: uniName, currency: "XAF" },
        });
        const r2 = await saveSystemSetting({
          key: "academic_config",
          value: {
            matriculePattern: pattern,
            requireFeeClearanceForRegistration: feeHold,
          },
        });
        setSaving(false);
        if (r1.success && r2.success) {
          toast.success("University settings updated.");
          router.refresh();
        } else {
          toast.error(!r1.success ? r1.error : !r2.success ? r2.error : "Error");
        }
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="uniName">University Name (Displayed on Transcripts &amp; Receipts)</Label>
        <Input
          id="uniName"
          value={uniName}
          onChange={(e) => setUniName(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pattern">Matriculation Number Pattern</Label>
        <Input
          id="pattern"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="AIU-{YEAR}-{DEPT}-{SEQ}"
          required
        />
        <p className="text-xs text-muted-foreground">
          Supported tokens: {"{YEAR}"}, {"{DEPT}"}, {"{SEQ}"}
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={feeHold}
          onChange={(e) => setFeeHold(e.target.checked)}
        />
        Block student course registration when outstanding tuition balance &gt; 0 XAF
      </label>
      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save Settings"}
      </Button>
    </form>
  );
}

export function ProfileUpdateForm({
  initialPhone,
  initialAddress,
  showAddress,
}: {
  initialPhone: string;
  initialAddress: string;
  showAddress: boolean;
}) {
  const router = useRouter();
  const [phone, setPhone] = React.useState(initialPhone);
  const [address, setAddress] = React.useState(initialAddress);
  const [saving, setSaving] = React.useState(false);

  return (
    <form
      className="space-y-4 rounded-xl border bg-card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const res = await updateOwnProfile({ phone, address });
        setSaving(false);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else toast.error(res.error);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone Number</Label>
        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      {showAddress && (
        <div className="space-y-1.5">
          <Label htmlFor="address">Residential Address</Label>
          <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? "Updating..." : "Update Contact Info"}
      </Button>
    </form>
  );
}
