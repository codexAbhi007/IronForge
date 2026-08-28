import { Skeleton } from "@/components/ui/skeleton";

export function RoutinesViewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Silhouette */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-32 rounded-lg bg-muted/40" />
          <Skeleton className="h-3.5 w-60 rounded-md bg-muted/30" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl bg-muted/40 shrink-0" />
      </div>

      {/* Generic 2-Column Silhouette Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-border/40 bg-muted/15 p-5 space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-5 w-44 rounded-md bg-muted/40" />
              <Skeleton className="h-3.5 w-72 rounded-md bg-muted/30" />
            </div>
            <div className="space-y-2 pt-2">
              <Skeleton className="h-9 w-full rounded-xl bg-muted/25" />
              <Skeleton className="h-9 w-full rounded-xl bg-muted/25" />
              <Skeleton className="h-9 w-full rounded-xl bg-muted/25" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
