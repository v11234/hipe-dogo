"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { FeeType, PaymentMethod } from "@prisma/client";
import { RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, DeleteActionButton } from "@/components/EntityFormDialog";
import {
  saveFeeStructure,
  deleteFeeStructure,
  awardScholarship,
  initiateMobileMoneyPayment,
  verifyPaymentWithProvider,
} from "@/lib/actions/finance";
import { formatCurrencyXAF } from "@/lib/types";

export function CreateFeeButton({
  years,
  programmes,
  levels,
}: {
  years: { id: string; name: string }[];
  programmes: { id: string; code: string; name: string }[];
  levels: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Add Fee Structure"
      title="Configure University Fee (XAF)"
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await saveFeeStructure({
              name: String(fd.get("name")),
              feeType: String(fd.get("feeType")) as FeeType,
              amount: Number(fd.get("amount")),
              academicYearId: String(fd.get("academicYearId")),
              programmeId: String(fd.get("programmeId") || "") || null,
              levelId: String(fd.get("levelId") || "") || null,
              isMandatory: fd.get("isMandatory") === "on",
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
            <Label htmlFor="name">Fee Name</Label>
            <Input id="name" name="name" placeholder="Annual Tuition — BSc CS" required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="feeType">Fee Category</Label>
              <select
                id="feeType"
                name="feeType"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="TUITION">Tuition</option>
                <option value="REGISTRATION">Registration</option>
                <option value="EXAMINATION">Examination</option>
                <option value="OTHER">Other Charge</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount (XAF)</Label>
              <Input id="amount" name="amount" type="number" min={500} step={500} required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
              <Label htmlFor="programmeId">Programme</Label>
              <select
                id="programmeId"
                name="programmeId"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">All Programmes</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.code}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="levelId">Level</Label>
              <select
                id="levelId"
                name="levelId"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">All Levels</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isMandatory" defaultChecked />
            Mandatory charge
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Save Fee</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function DeleteFeeBtn({ id }: { id: string }) {
  return <DeleteActionButton onDelete={() => deleteFeeStructure(id)} />;
}

export function AwardScholarshipButton({
  accounts,
}: {
  accounts: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Award Scholarship"
      title="Apply Scholarship or Fee Discount"
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await awardScholarship({
              feeAccountId: String(fd.get("feeAccountId")),
              name: String(fd.get("name")),
              amount: Number(fd.get("amount")),
              reason: String(fd.get("reason") || ""),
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
            <Label htmlFor="feeAccountId">Student Fee Account</Label>
            <select
              id="feeAccountId"
              name="feeAccountId"
              required
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Scholarship / Discount Name</Label>
              <Input id="name" name="name" placeholder="Academic Excellence Grant" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount">Discount Amount (XAF)</Label>
              <Input id="amount" name="amount" type="number" min={1000} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason / Reference</Label>
            <Input id="reason" name="reason" placeholder="Top GPA scholar 2025/2026" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>Apply Discount</Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function PayWithMobileMoneyButton({
  feeAccountId,
  maxBalance,
}: {
  feeAccountId: string;
  maxBalance: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <FormDialog
      triggerLabel="Pay with Mobile Money"
      title="Pay Tuition via MTN MoMo or Orange Money"
      description={`Outstanding balance: ${formatCurrencyXAF(maxBalance)}. Payments are verified server-side with the payment provider.`}
    >
      {(close) => (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            const fd = new FormData(e.currentTarget);
            const res = await initiateMobileMoneyPayment({
              feeAccountId,
              amount: Number(fd.get("amount")),
              method: String(fd.get("method")) as PaymentMethod,
              phoneNumber: String(fd.get("phoneNumber")),
            });
            setLoading(false);
            if (res.success) {
              toast.info(res.data?.instructions ?? res.message);
              close();
              router.refresh();
            } else toast.error(res.error);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="method">Payment Channel</Label>
            <select
              id="method"
              name="method"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="MTN_MOMO">MTN Mobile Money (MoMo)</option>
              <option value="ORANGE_MONEY">Orange Money (OM)</option>
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phoneNumber">Mobile Money Phone</Label>
              <Input
                id="phoneNumber"
                name="phoneNumber"
                placeholder="+237671234567"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount (XAF)</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                min={100}
                max={maxBalance}
                defaultValue={maxBalance}
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              <Smartphone className="h-4 w-4" />
              {loading ? "Initiating..." : "Send Payment Prompt"}
            </Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}

export function VerifyPaymentButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        const res = await verifyPaymentWithProvider(paymentId);
        setLoading(false);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else toast.error(res.error);
      }}
    >
      <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
      Verify Status
    </Button>
  );
}
