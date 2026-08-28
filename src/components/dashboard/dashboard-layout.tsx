"use client";

import { useMemo, useState } from "react";
import { Flame, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useThemeTransition } from "@/components/theme-transition-overlay";
import { useIronForge } from "@/hooks/use-iron-forge";
import { todayKey } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { DashboardOverview } from "./dashboard-overview";
import { WorkoutsView } from "./workouts-view";
import { RoutinesView } from "./routines-view";
import { ExercisesView } from "./exercises-view";
import { FoodLogView } from "./food-log-view";
import { AnalysisView } from "./analysis-view";
import { CalculatorsView } from "./calculators-view";
import { ProfileSettingsView } from "./profile-settings-view";
import { MobileBottomNav } from "./mobile-bottom-nav";

export function DashboardLayout() {
  const [activeTab, setActiveTab] = useState("overview");
  const { data } = useIronForge();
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

  const getTabTitle = () => {
    switch (activeTab) {
      case "overview":
        return "Dashboard Overview";
      case "workouts":
        return "Workouts & History";
      case "routines":
        return "Routines & Splits";
      case "exercises":
        return "Exercise Library";
      case "food-log":
        return "Daily Food & Nutrition";
      case "analysis":
        return "Strength & Volume Analytics";
      case "calculators":
        return "Fitness & Health Calculators";
      case "profile":
        return "Profile & Settings";
      default:
        return "Dashboard Overview";
    }
  };

  return (
    <SidebarProvider defaultOpen={true}>
      {/* Desktop & Tablet Navigation Sidebar */}
      <AppSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <SidebarInset className="min-h-screen bg-background overflow-x-hidden flex flex-col">
        {/* Top Navbar Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/95 backdrop-blur-xs px-3 sm:px-6">
          {/* Left: Mobile Logo & Brand / Desktop Sidebar Trigger & Breadcrumb */}
          <div className="flex items-center gap-2.5">
            {/* Mobile Brand (visible only on mobile/small screens) */}
            <button
              type="button"
              className="flex md:hidden items-center gap-2 cursor-pointer select-none focus:outline-hidden"
              onClick={() => setActiveTab("overview")}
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
                <span>{getTabTitle()}</span>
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

            <Button
              variant="ghost"
              size="icon-xs"
              onClick={toggleTheme}
              className="text-muted-foreground hover:text-foreground active:scale-90 transition-transform"
              title="Toggle theme"
            >
              {isDark ? (
                <Sun className="size-3.5" />
              ) : (
                <Moon className="size-3.5" />
              )}
            </Button>
          </div>
        </header>

        {/* Main Content Area (Extra bottom padding on mobile for bottom navigation) */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0 overflow-x-hidden pb-24 sm:pb-8">
          {activeTab === "overview" && (
            <DashboardOverview onNavigateTab={setActiveTab} />
          )}
          {activeTab === "workouts" && <WorkoutsView />}
          {activeTab === "routines" && <RoutinesView />}
          {activeTab === "exercises" && <ExercisesView />}
          {activeTab === "food-log" && <FoodLogView />}
          {activeTab === "analysis" && <AnalysisView />}
          {activeTab === "calculators" && <CalculatorsView />}
          {activeTab === "profile" && <ProfileSettingsView />}
        </main>
      </SidebarInset>

      {/* Duolingo-style Mobile Bottom Navigation */}
      <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </SidebarProvider>
  );
}
