import { Skeleton } from "@/components/ui/skeleton";

export function WorkoutsViewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Silhouette */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-36 rounded-lg bg-muted/40" />
          <Skeleton className="h-3.5 w-64 rounded-md bg-muted/30" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl bg-muted/40 shrink-0" />
      </div>

      {/* Search Input Silhouette */}
      <Skeleton className="h-10 w-full rounded-xl bg-muted/20" />

      {/* Stacked Workout Rows Silhouette */}
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-border/40 bg-muted/15 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-44 rounded-md bg-muted/40" />
              <Skeleton className="h-4 w-20 rounded-md bg-muted/30" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-24 rounded-md bg-muted/30" />
              <Skeleton className="h-3.5 w-20 rounded-md bg-muted/30" />
              <Skeleton className="h-3.5 w-28 rounded-md bg-muted/30" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
