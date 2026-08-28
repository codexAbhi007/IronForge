import { Skeleton } from "@/components/ui/skeleton";

export function ProgramsViewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header Silhouette */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-48 rounded-lg bg-muted/40" />
          <Skeleton className="h-3.5 w-80 rounded-md bg-muted/30" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-xl bg-muted/30" />
          <Skeleton className="h-9 w-36 rounded-xl bg-muted/40" />
        </div>
      </div>

      {/* 2-Column Programs Grid Silhouette */}
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-border/40 bg-muted/15 p-5 space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-5 w-48 rounded-md bg-muted/40" />
              <Skeleton className="h-3.5 w-full rounded-md bg-muted/30" />
            </div>
            <div className="flex gap-2 pt-2">
              {[1, 2, 3, 4].map((w) => (
                <Skeleton key={w} className="h-7 w-16 rounded-lg bg-muted/30" />
              ))}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-border/40">
              <Skeleton className="h-8 w-24 rounded-lg bg-muted/40" />
              <Skeleton className="h-8 w-16 rounded-lg bg-muted/30" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
