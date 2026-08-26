"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Iron Forge Global Error:", error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center select-none antialiased">
        <main className="max-w-md w-full space-y-6">
          <div className="space-y-2">
            <div className="size-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="size-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
              Critical Error
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
              An unexpected application error occurred.
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              size="sm"
              onClick={() => reset()}
              className="gap-2 text-xs font-semibold shadow-xs"
            >
              <RotateCcw className="size-3.5" />
              Try Again
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="text-xs font-medium"
            >
              Reload Page
            </Button>
          </div>
        </main>
      </body>
    </html>
  );
}
