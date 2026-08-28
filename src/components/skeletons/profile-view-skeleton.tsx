import { Skeleton } from "@/components/ui/skeleton";

export function ProfileViewSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
      {/* Header Silhouette */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-52 rounded-lg bg-muted/40" />
      </div>

      {/* 1. Personal Information Card Silhouette */}
      <div className="rounded-2xl border border-border/40 bg-muted/15 p-6 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40 rounded-md bg-muted/40" />
          <Skeleton className="h-3 w-56 rounded-md bg-muted/30" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="h-10 w-full rounded-xl bg-muted/25" />
          <Skeleton className="h-10 w-full rounded-xl bg-muted/25" />
        </div>
      </div>

      {/* 2. Gym Gate QR Card Silhouette */}
      <div className="rounded-2xl border border-border/40 bg-muted/15 p-6 space-y-4">
        <Skeleton className="h-4 w-48 rounded-md bg-muted/40" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="h-24 w-full rounded-xl bg-muted/25" />
          <Skeleton className="h-24 w-full rounded-xl bg-muted/25" />
        </div>
      </div>

      {/* Save Button Silhouette */}
      <Skeleton className="h-10 w-36 rounded-xl bg-muted/40" />
    </div>
  );
}
