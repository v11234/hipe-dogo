import { Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CreateAnnouncementButton,
  DeleteAnnouncementBtn,
} from "@/components/system/SystemClient";
import { formatDate } from "@/lib/types";

export default async function AnnouncementsPage() {
  const ctx = await requireAuth();

  const announcements = await prisma.announcement.findMany({
    where:
      ctx.role === Role.ADMIN
        ? {}
        : { OR: [{ targetRole: null }, { targetRole: ctx.role }] },
    include: { createdBy: true },
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="University Announcements"
        description="Official notices from university administration."
        actions={ctx.role === Role.ADMIN ? <CreateAnnouncementButton /> : undefined}
      />

      {announcements.length === 0 ? (
        <EmptyState title="No announcements" description="University notices will appear here." />
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <Card key={a.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>{a.title}</CardTitle>
                    <Badge variant="secondary">{a.targetRole ?? "ALL"}</Badge>
                  </div>
                  <CardDescription className="mt-1">
                    Posted by {a.createdBy.username} on {formatDate(a.publishedAt)}
                  </CardDescription>
                </div>
                {ctx.role === Role.ADMIN && <DeleteAnnouncementBtn id={a.id} />}
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-foreground/90">{a.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
