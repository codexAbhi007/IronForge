"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Iron Forge Application Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="max-w-md w-full text-center space-y-6">
        {/* Error Visual */}
        <div className="relative mx-auto size-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-destructive/20 blur-xl animate-pulse" />
          <div className="relative size-20 rounded-3xl border border-destructive/40 bg-card shadow-2xl flex items-center justify-center">
            <AlertTriangle className="size-10 text-destructive" />
          </div>
        </div>

        {/* Text */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-destructive/30 bg-destructive/10 text-destructive text-xs font-semibold">
            Application Exception
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Something Went Wrong
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            An unexpected error occurred while rendering your workout session or
            state.
          </p>
        </div>

        {/* Error Details Box */}
        {error?.message && (
          <div className="p-3.5 rounded-xl border bg-muted/20 text-left space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Error Details:
            </span>
            <p className="text-xs font-mono text-destructive/90 break-words line-clamp-3">
              {error.message}
            </p>
            {error.digest && (
              <span className="text-[10px] font-mono text-muted-foreground block pt-1">
                Digest Code: {error.digest}
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Button
            type="button"
            onClick={() => reset()}
            size="sm"
            className="w-full sm:w-auto gap-2 text-xs font-semibold shadow-xs"
          >
            <RotateCcw className="size-3.5" />
            Try Again
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.reload()}
            size="sm"
            className="w-full sm:w-auto gap-2 text-xs font-medium"
          >
            <RefreshCw className="size-3.5" />
            Reload Page
          </Button>

          <Link href="/" className="w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full gap-2 text-xs font-medium"
            >
              <Home className="size-3.5" />
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
