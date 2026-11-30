"use client";

import * as React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isDbConnection =
    error.message?.includes("Can't reach database server") ||
    error.message?.includes("PrismaClientInitializationError") ||
    error.message?.includes("P1001");

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-lg border-destructive/30">
        <CardHeader className="flex flex-row items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <CardTitle>
              {isDbConnection
                ? "Database Temporarily Unreachable"
                : "Something went wrong"}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {isDbConnection
                ? "Your Neon PostgreSQL compute may be waking from sleep or your network connection dipped."
                : "An unexpected error occurred while loading this page."}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="rounded-md bg-muted p-3 font-mono text-xs text-muted-foreground break-all">
            {error.message || "Unknown server error"}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => reset()} size="sm">
              <RefreshCw className="h-4 w-4" />
              Retry Now
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
