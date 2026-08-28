import { Skeleton } from "@/components/ui/skeleton";

export function DashboardOverviewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 4 KPI Metric Cards Silhouette */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-border/40 bg-muted/15 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20 rounded-md bg-muted/40" />
              <Skeleton className="size-7 rounded-lg bg-muted/40" />
            </div>
            <Skeleton className="h-7 w-28 rounded-md bg-muted/50" />
            <Skeleton className="h-3 w-20 rounded-md bg-muted/30" />
          </div>
        ))}
      </div>

      {/* Main Chart Silhouette Box */}
      <div className="rounded-2xl border border-border/40 bg-muted/15 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40 rounded-md bg-muted/40" />
            <Skeleton className="h-3 w-56 rounded-md bg-muted/30" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-7 w-16 rounded-md bg-muted/30" />
            <Skeleton className="h-7 w-16 rounded-md bg-muted/30" />
          </div>
        </div>
        <div className="h-56 w-full rounded-xl bg-muted/20 flex items-end justify-between p-4 gap-3">
          {[40, 65, 30, 80, 55, 90, 45].map((h, idx) => (
            <Skeleton key={idx} className="flex-1 rounded-t-md bg-muted/40" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>

      {/* Activity Heatmap Silhouette */}
      <div className="rounded-2xl border border-border/40 bg-muted/15 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-32 rounded-md bg-muted/40" />
          <Skeleton className="h-3 w-24 rounded-md bg-muted/30" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl bg-muted/20" />
      </div>

      {/* Recent Workouts Row Silhouette */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-32 rounded-md bg-muted/40" />
          <Skeleton className="h-4 w-20 rounded-md bg-muted/30" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-border/40 bg-muted/15 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28 rounded-md bg-muted/40" />
                <Skeleton className="h-4 w-12 rounded-full bg-muted/30" />
              </div>
              <Skeleton className="h-3 w-32 rounded-md bg-muted/30" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
