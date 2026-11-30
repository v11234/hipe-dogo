import Link from "next/link";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MarkAllReadButton } from "@/components/system/SystemClient";
import { formatDateTime } from "@/lib/types";

export default async function NotificationsPage() {
  const ctx = await requireAuth();

  const notifications = await prisma.notification.findMany({
    where: { userId: ctx.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Real-time alerts for course registrations, published results, assignments, and verified payments."
        actions={notifications.some((n) => !n.isRead) ? <MarkAllReadButton /> : undefined}
      />

      {notifications.length === 0 ? (
        <EmptyState title="You're all caught up" description="No notifications to display." />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card key={n.id} className={n.isRead ? "opacity-75" : "border-primary/40"}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={n.isRead ? "secondary" : "info"}>{n.type}</Badge>
                    <p className="text-sm font-semibold">{n.title}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                </div>
                {n.link && (
                  <Link href={n.link} className="text-xs font-medium text-primary hover:underline">
                    Open &rarr;
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
