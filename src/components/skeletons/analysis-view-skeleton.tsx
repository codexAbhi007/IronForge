import { Skeleton } from "@/components/ui/skeleton";

export function AnalysisViewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header Silhouette */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-60 rounded-lg bg-muted/40" />
          <Skeleton className="h-3.5 w-80 rounded-md bg-muted/30" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-xl bg-muted/30" />
          <Skeleton className="h-9 w-32 rounded-xl bg-muted/40" />
        </div>
      </div>

      {/* 6 Metric KPI Boxes Silhouette */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-xl border border-border/40 bg-muted/15 p-3 space-y-2">
            <Skeleton className="h-3 w-16 rounded-md bg-muted/40" />
            <Skeleton className="h-6 w-20 rounded-md bg-muted/50" />
            <Skeleton className="h-2.5 w-24 rounded-md bg-muted/30" />
          </div>
        ))}
      </div>

      {/* Tab Strip Silhouette */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1.5 bg-muted/20 rounded-xl">
        {[1, 2, 3, 4, 5, 6].map((t) => (
          <Skeleton key={t} className="h-8 w-full rounded-lg bg-muted/30" />
        ))}
      </div>

      {/* Large Chart Box Silhouette */}
      <div className="rounded-2xl border border-border/40 bg-muted/15 p-5 space-y-4">
        <Skeleton className="h-4 w-44 rounded-md bg-muted/40" />
        <Skeleton className="h-72 w-full rounded-xl bg-muted/20" />
      </div>
    </div>
  );
}
