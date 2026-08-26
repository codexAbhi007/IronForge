"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Iron Forge Global Root Error:", error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 antialiased">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="relative mx-auto size-24 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-destructive/20 blur-xl animate-pulse" />
            <div className="relative size-20 rounded-3xl border border-destructive/40 bg-card shadow-2xl flex items-center justify-center">
              <AlertTriangle className="size-10 text-destructive" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Critical System Error
            </h1>
            <p className="text-xs text-muted-foreground">
              The application encountered an unexpected runtime error.
            </p>
          </div>

          {error?.message && (
            <div className="p-3 rounded-xl border bg-muted/20 text-left">
              <p className="text-xs font-mono text-destructive break-words">
                {error.message}
              </p>
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <Button
              type="button"
              onClick={() => reset()}
              size="sm"
              className="gap-2 text-xs font-semibold"
            >
              <RotateCcw className="size-3.5" />
              Reset & Try Again
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => window.location.reload()}
              size="sm"
              className="text-xs"
            >
              Reload Application
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
