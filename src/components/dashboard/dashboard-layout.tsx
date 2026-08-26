"use client";

import { useState } from "react";
import { Moon, Plus, Sun } from "lucide-react";
import { useTheme } from "next-themes";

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
import { ProfileSettingsView } from "./profile-settings-view";
import { NewWorkoutDialog } from "./new-workout-dialog";

export function DashboardLayout() {
  const [activeTab, setActiveTab] = useState("overview");
  const { theme, setTheme } = useTheme();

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
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span className="text-muted-foreground hidden sm:inline">
                Iron Forge
              </span>
              <span className="text-muted-foreground hidden sm:inline">/</span>
              <span>{getTabTitle()}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="text-muted-foreground hover:text-foreground"
              title="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="size-3.5" />
              ) : (
                <Moon className="size-3.5" />
              )}
            </Button>

            <NewWorkoutDialog
              trigger={
                <Button size="xs" className="gap-1.5 font-medium shadow-xs">
                  <Plus className="size-3.5" />
                  <span className="hidden sm:inline">Log Workout</span>
                </Button>
              }
            />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0 overflow-x-hidden">
          {activeTab === "overview" && (
            <DashboardOverview onNavigateTab={setActiveTab} />
          )}
          {activeTab === "workouts" && <WorkoutsView />}
          {activeTab === "routines" && <RoutinesView />}
          {activeTab === "exercises" && <ExercisesView />}
          {activeTab === "profile" && <ProfileSettingsView />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
