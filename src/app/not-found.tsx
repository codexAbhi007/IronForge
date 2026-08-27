"use client";

import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="max-w-md w-full space-y-6">
        <div className="flex flex-col items-center gap-2">
          <img
            src="/assets/starke_logo.png"
            alt="Stärke Logo"
            className="size-12 object-contain"
          />
          <p className="text-5xl font-black tracking-tight text-primary">404</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
            Page Not Found
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
            The page you are looking for doesn&apos;t exist or may have been
            moved.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.history.back()}
            className="gap-2 text-xs font-medium"
          >
            <ArrowLeft className="size-3.5" />
            Go Back
          </Button>

          <Link href="/">
            <Button size="sm" className="gap-2 text-xs font-semibold shadow-xs">
              <Home className="size-3.5" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
