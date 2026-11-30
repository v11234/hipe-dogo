"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Check, Send, Save, XCircle, Globe, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  saveCourseMarks,
  reviewCourseResults,
  runAcademicProgression,
} from "@/lib/actions/results";

export interface MarkRow {
  registrationId: string;
  matricule: string;
  studentName: string;
  caScore: number;
  examScore: number;
  status: string;
  letterGrade?: string;
}

export function MarkEntryTable({
  courseAllocationId,
  maxCa,
  maxExam,
  maxMark,
  rows,
  isLecturer,
}: {
  courseAllocationId: string;
  maxCa: number;
  maxExam: number;
  maxMark: number;
  rows: MarkRow[];
  isLecturer: boolean;
}) {
  const router = useRouter();
  const [scores, setScores] = React.useState<
    Record<string, { ca: string; exam: string }>
  >(() =>
    Object.fromEntries(
      rows.map((r) => [
        r.registrationId,
        { ca: String(r.caScore), exam: String(r.examScore) },
      ])
    )
  );
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (submitForApproval: boolean) => {
    if (
      submitForApproval &&
      !window.confirm(
        "Submit results to Admin for approval? Submitted marks will be locked from lecturer edits."
      )
    ) {
      return;
    }
    setSaving(true);
    const res = await saveCourseMarks({
      courseAllocationId,
      submitForApproval,
      entries: rows.map((r) => ({
        registrationId: r.registrationId,
        caScore: Number(scores[r.registrationId]?.ca ?? 0),
        examScore: Number(scores[r.registrationId]?.exam ?? 0),
      })),
    });
    setSaving(false);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3 text-left">Matricule</th>
              <th className="p-3 text-left">Student</th>
              <th className="p-3 text-left">CA (/{maxCa})</th>
              <th className="p-3 text-left">Exam (/{maxExam})</th>
              <th className="p-3 text-left">Total (/{maxMark})</th>
              <th className="p-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => {
              const locked =
                isLecturer &&
                ["SUBMITTED", "APPROVED", "PUBLISHED"].includes(r.status);
              const ca = Number(scores[r.registrationId]?.ca ?? 0);
              const exam = Number(scores[r.registrationId]?.exam ?? 0);
              const total = Number((ca + exam).toFixed(2));

              return (
                <tr key={r.registrationId}>
                  <td className="p-3 font-mono text-xs">{r.matricule}</td>
                  <td className="p-3 font-medium">{r.studentName}</td>
                  <td className="p-3">
                    <Input
                      type="number"
                      step="0.25"
                      min={0}
                      max={maxCa}
                      disabled={locked}
                      value={scores[r.registrationId]?.ca ?? "0"}
                      onChange={(e) =>
                        setScores((p) => ({
                          ...p,
                          [r.registrationId]: {
                            ...p[r.registrationId],
                            ca: e.target.value,
                          },
                        }))
                      }
                      className="h-8 w-24"
                    />
                  </td>
                  <td className="p-3">
                    <Input
                      type="number"
                      step="0.25"
                      min={0}
                      max={maxExam}
                      disabled={locked}
                      value={scores[r.registrationId]?.exam ?? "0"}
                      onChange={(e) =>
                        setScores((p) => ({
                          ...p,
                          [r.registrationId]: {
                            ...p[r.registrationId],
                            exam: e.target.value,
                          },
                        }))
                      }
                      className="h-8 w-24"
                    />
                  </td>
                  <td className="p-3 font-semibold">{total.toFixed(2)}</td>
                  <td className="p-3">
                    <Badge
                      variant={
                        r.status === "PUBLISHED"
                          ? "success"
                          : r.status === "APPROVED"
                            ? "info"
                            : r.status === "REJECTED"
                              ? "destructive"
                              : "secondary"
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={saving || rows.length === 0}
          onClick={() => handleSave(false)}
        >
          <Save className="h-4 w-4" />
          Save Draft
        </Button>
        <Button
          disabled={saving || rows.length === 0}
          onClick={() => handleSave(true)}
        >
          <Send className="h-4 w-4" />
          Submit for Admin Approval
        </Button>
      </div>
    </div>
  );
}

export function ResultApprovalButtons({
  courseId,
  semesterId,
  status,
}: {
  courseId: string;
  semesterId: string;
  status: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const act = async (decision: "APPROVE" | "REJECT" | "PUBLISH") => {
    let rejectionReason: string | undefined;
    if (decision === "REJECT") {
      rejectionReason =
        window.prompt("Enter reason for rejecting these results:") ?? undefined;
      if (!rejectionReason) return;
    }
    setLoading(true);
    const res = await reviewCourseResults({
      courseId,
      semesterId,
      decision,
      rejectionReason,
    });
    setLoading(false);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {status === "SUBMITTED" && (
        <>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => act("APPROVE")}>
            <Check className="h-3.5 w-3.5" />
            Approve
          </Button>
          <Button size="sm" variant="destructive" disabled={loading} onClick={() => act("REJECT")}>
            <XCircle className="h-3.5 w-3.5" />
            Reject
          </Button>
        </>
      )}
      {(status === "SUBMITTED" || status === "APPROVED") && (
        <Button size="sm" disabled={loading} onClick={() => act("PUBLISH")}>
          <Globe className="h-3.5 w-3.5" />
          Publish
        </Button>
      )}
    </div>
  );
}

export function RunProgressionButton({ academicYearId }: { academicYearId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <Button
      disabled={loading}
      onClick={async () => {
        if (
          !window.confirm(
            "Run end-of-year academic progression for all active students with published results?"
          )
        )
          return;
        setLoading(true);
        const res = await runAcademicProgression(academicYearId);
        setLoading(false);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else toast.error(res.error);
      }}
    >
      <TrendingUp className="h-4 w-4" />
      {loading ? "Processing Progression..." : "Run Academic Progression"}
    </Button>
  );
}
