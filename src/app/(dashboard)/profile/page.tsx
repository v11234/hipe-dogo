import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileUpdateForm } from "@/components/system/SystemClient";

export default async function ProfilePage() {
  const ctx = await requireAuth();

  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    include: {
      adminProfile: true,
      lecturer: { include: { department: true } },
      student: { include: { programme: true, currentLevel: true } },
    },
  });

  if (!user) return null;

  const phone =
    user.student?.phone ?? user.lecturer?.phone ?? user.adminProfile?.phone ?? "";
  const address = user.student?.address ?? user.lecturer?.address ?? "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="View your university account details and update permitted contact information."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{ctx.displayName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role</span>
              <Badge variant="secondary">{user.role}</Badge>
            </div>
            {user.student && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Matricule</span>
                  <span className="font-mono font-semibold">{user.student.matricule}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Programme</span>
                  <span>{user.student.programme.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Level</span>
                  <span>{user.student.currentLevel.name}</span>
                </div>
              </>
            )}
            {user.lecturer && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Staff ID</span>
                  <span className="font-mono font-semibold">{user.lecturer.staffId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Department</span>
                  <span>{user.lecturer.department.name}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <ProfileUpdateForm
          initialPhone={phone}
          initialAddress={address}
          showAddress={user.role !== Role.ADMIN}
        />
      </div>
    </div>
  );
}
