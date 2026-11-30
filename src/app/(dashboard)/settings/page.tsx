import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { SystemSettingsForm } from "@/components/system/SystemClient";

export default async function SettingsPage() {
  await requireRole([Role.ADMIN]);

  const [uniSetting, acadSetting] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { key: "university_profile" } }),
    prisma.systemSetting.findUnique({ where: { key: "academic_config" } }),
  ]);

  const uniName =
    (uniSetting?.value as { name?: string } | null)?.name ??
    "HIPE — The Career Builder";
  const matriculePattern =
    (acadSetting?.value as { matriculePattern?: string } | null)
      ?.matriculePattern ?? "HIPE-{YEAR}-{DEPT}-{SEQ}";
  const feeHold = Boolean(
    (acadSetting?.value as { requireFeeClearanceForRegistration?: boolean } | null)
      ?.requireFeeClearanceForRegistration
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="University System Settings"
        description="Configure institution identity, matriculation number format, and financial registration holds."
      />
      <SystemSettingsForm
        initialUniName={uniName}
        initialMatriculePattern={matriculePattern}
        initialFeeHold={feeHold}
      />
    </div>
  );
}
