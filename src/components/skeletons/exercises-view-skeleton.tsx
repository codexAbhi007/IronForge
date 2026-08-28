import { Skeleton } from "@/components/ui/skeleton";

export function ExercisesViewSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 animate-in fade-in duration-200">
      {/* 2-Column Split View Silhouette */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT COLUMN: Main Detail Placeholder */}
        <div className="flex-1 w-full min-w-0 space-y-3">
          <Skeleton className="h-7 w-28 rounded-lg bg-muted/40" />
          <div className="rounded-2xl border border-border/40 bg-muted/15 p-6 space-y-4 min-h-[380px]">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20 rounded-md bg-muted/40" />
              <Skeleton className="h-5 w-20 rounded-md bg-muted/30" />
            </div>
            <Skeleton className="h-7 w-64 rounded-md bg-muted/40" />
            <Skeleton className="h-3.5 w-40 rounded-md bg-muted/30" />
            <div className="grid grid-cols-2 gap-3 pt-4">
              <Skeleton className="h-16 w-full rounded-xl bg-muted/25" />
              <Skeleton className="h-16 w-full rounded-xl bg-muted/25" />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Library Panel Silhouette */}
        <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-24 rounded-md bg-muted/40" />
            <Skeleton className="h-8 w-20 rounded-lg bg-muted/30" />
          </div>
          <Skeleton className="h-9 w-full rounded-xl bg-muted/20" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="rounded-xl border border-border/40 bg-muted/15 p-3 space-y-2">
                <Skeleton className="h-4 w-36 rounded-md bg-muted/40" />
                <Skeleton className="h-3 w-20 rounded-md bg-muted/30" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
