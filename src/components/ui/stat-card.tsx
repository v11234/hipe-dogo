import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  accentClass?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  accentClass = "bg-primary/10 text-primary",
}: StatCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="truncate text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:text-xs">
              {title}
            </p>
            <p className="break-words text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {value}
            </p>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10",
              accentClass
            )}
          >
            {icon}
          </div>
        </div>
        {trend && (
          <p className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
