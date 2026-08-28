import { Skeleton } from "@/components/ui/skeleton";

export function CalculatorsViewSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header Silhouette */}
      <div className="space-y-1.5 border-b pb-4">
        <Skeleton className="h-8 w-64 rounded-lg bg-muted/40" />
        <Skeleton className="h-4 w-96 rounded-md bg-muted/30" />
      </div>

      {/* 4 Calculator Navigation Tabs Silhouette */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-muted/20 rounded-xl">
        {[1, 2, 3, 4].map((c) => (
          <Skeleton key={c} className="h-9 w-full rounded-lg bg-muted/30" />
        ))}
      </div>

      {/* 2-Column Grid: Form + Results Silhouette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-border/40 bg-muted/15 p-6 space-y-4">
          <Skeleton className="h-5 w-40 rounded-md bg-muted/40" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 w-full rounded-xl bg-muted/25" />
            <Skeleton className="h-10 w-full rounded-xl bg-muted/25" />
          </div>
          <Skeleton className="h-10 w-full rounded-xl bg-muted/25" />
          <Skeleton className="h-10 w-full rounded-xl bg-muted/25" />
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-border/40 bg-muted/15 p-6 space-y-4">
          <Skeleton className="h-5 w-40 rounded-md bg-muted/40" />
          <Skeleton className="h-28 w-full rounded-2xl bg-muted/25" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 w-full rounded-xl bg-muted/25" />
            <Skeleton className="h-20 w-full rounded-xl bg-muted/25" />
          </div>
        </div>
      </div>
    </div>
  );
}
