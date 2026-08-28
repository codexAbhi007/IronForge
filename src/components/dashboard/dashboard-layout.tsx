"use client";

import { useMemo, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Flame, Loader2, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useThemeTransition } from "@/components/theme-transition-overlay";
import { useStarke } from "@/hooks/use-starke";
import { todayKey } from "@/lib/utils";
import { OnboardingFlow } from "@/onboarding/onboarding-flow";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { ThemeToggle } from "@/components/theme-toggle";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, hydrated } = useStarke();
  const { theme, resolvedTheme } = useTheme();
  const { toggleTheme } = useThemeTransition();

  const isDark = (resolvedTheme || theme) === "dark";

  // Calculate current workout streak
  const streak = useMemo(() => {
    const validWorkouts = (data.workouts || []).filter(
      (w) => !w.checkInTime || Boolean(w.checkOutTime || w.completedAt),
    );
    const dates = new Set(validWorkouts.map((w) => w.date));
    let count = 0;
    const todayStr = todayKey();
    let checkDate = new Date();
    if (!dates.has(todayStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while (true) {
      const dStr = checkDate.toISOString().split("T")[0];
      if (dates.has(dStr)) {
        count++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return count;
  }, [data.workouts]);

  const getPageTitle = () => {
    if (pathname === "/") return "Dashboard Overview";
    if (pathname.startsWith("/workouts")) return "Workouts & History";
    if (pathname.startsWith("/routines")) return "Routines & Splits";
    if (pathname.startsWith("/programs"))
      return "Training Programs & Mesocycles";
    if (pathname.startsWith("/exercises")) return "Exercise Library";
    if (pathname.startsWith("/food-log")) return "Daily Food & Nutrition";
    if (pathname.startsWith("/analysis")) return "Strength & Volume Analytics";
    if (pathname.startsWith("/calculators"))
      return "Fitness & Health Calculators";
    if (pathname.startsWith("/profile") || pathname.startsWith("/settings"))
      return "Profile & Settings";
    return "Dashboard Overview";
  };

  if (hydrated && !data.profile) {
    return <OnboardingFlow />;
  }

  return (
    <SidebarProvider defaultOpen={true}>
      {/* Desktop & Tablet Navigation Sidebar */}
      <AppSidebar />

      <SidebarInset className="min-h-screen bg-background overflow-x-hidden flex flex-col">
        {/* Top Navbar Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/95 backdrop-blur-xs px-3 sm:px-6">
          {/* Left: Mobile Logo & Brand / Desktop Sidebar Trigger & Breadcrumb */}
          <div className="flex items-center gap-2.5">
            {/* Mobile Brand (visible only on mobile/small screens) */}
            <button
              type="button"
              className="flex md:hidden items-center gap-2 cursor-pointer select-none focus:outline-hidden"
              onClick={() => router.push("/")}
            >
              <img
                src="/assets/starke_logo.png"
                alt="Stärke Logo"
                className="size-7 object-contain rounded-md shrink-0"
              />
              <span className="font-bold text-base tracking-tight text-foreground">
                Stärke
              </span>
            </button>

            {/* Desktop Sidebar Toggle & Breadcrumb (hidden on mobile) */}
            <div className="hidden md:flex items-center gap-2">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <span className="text-muted-foreground">Stärke</span>
                <span className="text-muted-foreground">/</span>
                <span>{getPageTitle()}</span>
              </div>
            </div>
          </div>

          {/* Right: Streak & Theme Toggle */}
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-semibold"
              title={`${streak} day workout streak`}
            >
              <Flame className="size-3.5 fill-amber-500/20" />
              <span>{streak}</span>
            </div>

            <ThemeToggle />
          </div>
        </header>

        {/* Main Content Area (Extra bottom padding on mobile for bottom navigation) */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0 overflow-x-hidden pb-24 sm:pb-8">
          {children}
        </main>
      </SidebarInset>

      {/* Duolingo-style Mobile Bottom Navigation */}
      <MobileBottomNav />
    </SidebarProvider>
  );
}
