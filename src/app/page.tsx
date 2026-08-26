"use client";

import { OnboardingFlow } from "@/onboarding/onboarding-flow";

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

  if (!data.profile) {
    return <OnboardingFlow />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border bg-card p-8 shadow-sm">
        <p className="text-sm font-medium text-primary">
          Iron Forge
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Welcome, {data.profile.firstName}.
        </h1>

        <p className="mt-3 text-muted-foreground">
          Your profile has been saved locally.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Weight
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.profile.weight ?? "—"} kg
            </p>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Height
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.profile.height ?? "—"} cm
            </p>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Goals
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.profile.goals.length}
            </p>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">
              Daily steps
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {data.profile.dailySteps ?? "—"}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}