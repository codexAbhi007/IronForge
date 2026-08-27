"use client";

import { OnboardingFlow } from "@/onboarding/onboarding-flow";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { useIronForge } from "@/hooks/use-iron-forge";

export default function Home() {
  const { data, hydrated } = useIronForge();

  if (!hydrated) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3">
        <img
          src="/assets/starke_logo.png"
          alt="Stärke Logo"
          className="size-12 object-contain animate-pulse"
        />
        <p className="text-xs font-medium text-muted-foreground animate-pulse">
          Loading Stärke...
        </p>
      </main>
    );
  }

  if (!data.profile) {
    return <OnboardingFlow />;
  }

  return <DashboardLayout />;
}
