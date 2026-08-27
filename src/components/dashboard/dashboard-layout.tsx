"use client";

import { useState } from "react";
import { HelpCircle, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useThemeTransition } from "@/components/theme-transition-overlay";
import { AppWalkthrough, restartAppWalkthrough } from "./app-walkthrough";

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
  const { theme, resolvedTheme } = useTheme();
  const { toggleTheme } = useThemeTransition();

  const isDark = (resolvedTheme || theme) === "dark";

  const getTabTitle = () => {
    switch (activeTab) {
      case "overview":
        return "Dashboard Overview";
      case "workouts":
        return "Workouts & History";
      case "routines":
        return "Routine Splits";
      case "exercises":
        return "Exercise Library";
      case "food-log":
        return "Food & Nutrition Log";
      case "analysis":
        return "Deep Analytics & Statistics";
      case "calculators":
        return "Fitness & Health Calculators";
      case "profile":
        return "Settings & Profile";
      default:
        return "Dashboard";
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <SidebarInset className="bg-background flex flex-col min-h-screen min-w-0 overflow-x-hidden w-full">
        {/* Top Header (Clean on mobile, breadcrumb on desktop) */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1 hidden sm:inline-flex" />
            <div className="flex items-center gap-2 sm:hidden">
              <img
                src="/assets/starke_logo.png"
                alt="Stärke Logo"
                className="size-7 object-contain rounded-md"
              />
              <span className="text-sm font-bold tracking-tight text-foreground">
                Stärke
              </span>
            </div>
            <Separator
              orientation="vertical"
              className="mr-2 h-4 hidden sm:block"
            />
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span className="text-muted-foreground hidden sm:inline">
                Stärke
              </span>
              <span className="text-muted-foreground hidden sm:inline">/</span>
              <span className="hidden sm:inline">{getTabTitle()}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => restartAppWalkthrough()}
              className="gap-1 text-xs text-muted-foreground hover:text-foreground inline-flex"
              title="Feature Tour & Walkthrough"
            >
              <HelpCircle className="size-3.5 text-primary" />
              <span className="hidden xs:inline">Tour</span>
            </Button>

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

      {/* Interactive App Walkthrough */}
      <AppWalkthrough />
    </SidebarProvider>
  );
}
