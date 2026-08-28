import { Loader2 } from "lucide-react";

interface PageSpinnerProps {
  label?: string;
}

export function PageSpinner({ label = "Loading..." }: PageSpinnerProps) {
  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-3 p-6">
      <Loader2 className="size-7 animate-spin text-primary" />
      {label && (
        <span className="text-xs font-medium text-muted-foreground animate-pulse">
          {label}
        </span>
      )}
    </div>
  );
}
