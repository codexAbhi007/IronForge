"use client";

import { OnboardingFlow } from "@/onboarding/onboarding-flow";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { useIronForge } from "@/hooks/use-iron-forge";

export default function Home() {
  const { data, hydrated } = useIronForge();

  if (!hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground animate-pulse">
          Loading Iron Forge...
        </p>
      </main>
    );
  }

  if (!data.profile) {
    return <OnboardingFlow />;
  }

  return <DashboardLayout />;
}