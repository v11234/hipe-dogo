import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AdminPermissionEditor } from "@/components/people/PeopleForms";

export default async function AdminPermissionsPage() {
  await requireRole([Role.ADMIN]);

  const admins = await prisma.adminProfile.findMany({
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrator Permissions"
        description="Delegate academic, examination approval, finance, and system responsibilities across Admin accounts without introducing extra actor roles."
      />

      <div className="space-y-4">
        {admins.map((a) => (
          <Card key={a.id}>
            <CardHeader>
              <CardTitle>
                {a.firstName} {a.lastName}
              </CardTitle>
              <CardDescription>
                {a.user.email} &middot; @{a.user.username}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AdminPermissionEditor
                adminProfileId={a.id}
                initialSuper={a.isSuperAdmin}
                initialPermissions={a.permissions}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
