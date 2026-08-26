"use client";

import { useIronForge } from "@/hooks/use-iron-forge";

export default function Home() {
  const { data, hydrated } = useIronForge();

  if (!hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Loading Iron Forge...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border bg-card p-8 shadow-sm">
        <p className="text-sm font-medium text-muted-foreground">
          Iron Forge v0
        </p>

        <h1 className="mt-2 text-4xl font-bold tracking-tight">
          Foundation ready.
        </h1>

        <p className="mt-4 text-muted-foreground">
          Local-first workout logging is initialized.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Categories
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.categories.length}
            </p>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Exercises
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.exercises.length}
            </p>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Routines
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.routines.length}
            </p>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Workouts
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.workouts.length}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
} 