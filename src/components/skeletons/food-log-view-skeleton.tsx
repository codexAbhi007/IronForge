import { Skeleton } from "@/components/ui/skeleton";

export function FoodLogViewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Silhouette */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-40 rounded-lg bg-muted/40" />
          <Skeleton className="h-3.5 w-64 rounded-md bg-muted/30" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-xl bg-muted/30" />
          <Skeleton className="h-9 w-28 rounded-xl bg-muted/40" />
        </div>
      </div>

      {/* Date Navigation Silhouette */}
      <div className="rounded-xl border border-border/40 bg-muted/15 p-2.5 flex items-center justify-between">
        <Skeleton className="size-8 rounded-lg bg-muted/30" />
        <Skeleton className="h-5 w-44 rounded-md bg-muted/40" />
        <Skeleton className="size-8 rounded-lg bg-muted/30" />
      </div>

      {/* Daily Nutrition Summary Card Silhouette */}
      <div className="rounded-2xl border border-border/40 bg-muted/15 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-44 rounded-md bg-muted/40" />
          <Skeleton className="h-4 w-40 rounded-md bg-muted/30" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-border/40 bg-muted/20 p-3.5 space-y-2">
              <Skeleton className="h-3.5 w-16 rounded-md bg-muted/40" />
              <Skeleton className="h-6 w-20 rounded-md bg-muted/50" />
              <Skeleton className="h-1.5 w-full rounded-full bg-muted/30" />
            </div>
          ))}
        </div>
      </div>

      {/* Meals List Silhouette */}
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-xl border border-border/40 bg-muted/15 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-24 rounded-md bg-muted/40" />
              <Skeleton className="h-4 w-16 rounded-md bg-muted/30" />
            </div>
            <Skeleton className="h-8 w-full rounded-lg bg-muted/25" />
          </div>
        ))}
      </div>
    </div>
  );
}
