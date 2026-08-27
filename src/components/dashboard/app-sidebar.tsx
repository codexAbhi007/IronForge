"use client";

import {
  BookOpen,
  Calculator,
  CalendarDays,
  Dumbbell,
  LayoutDashboard,
  LineChart,
  Moon,
  Plus,
  Settings,
  Sun,
  UtensilsCrossed,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useIronForge } from "@/hooks/use-iron-forge";
import { todayKey } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { NewWorkoutDialog } from "./new-workout-dialog";

interface AppSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function AppSidebar({ activeTab, setActiveTab }: AppSidebarProps) {
  const { data } = useIronForge();
  const { theme, setTheme } = useTheme();
  const { isMobile, setOpenMobile } = useSidebar();
  const profile = data.profile;

  const totalWorkouts = data.workouts.length;
  const totalExercises = data.exercises.length;
  const totalRoutines = data.routines.length;

  const todayKeyStr = todayKey();
  const todayFoodLog = data.foodLogs?.find((d) => d.date === todayKeyStr);
  const todayMealsCount = todayFoodLog?.meals?.length || 0;

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar collapsible="icon" className="border-r">
      {/* Sidebar Header with Brand */}
      <SidebarHeader className="border-b px-3 py-3">
        <div className="flex items-center gap-3">
          <img
            src="/assets/starke_logo.png"
            alt="Stärke Logo"
            className="size-10 object-contain rounded-lg shrink-0"
          />

          <div className="flex flex-col group-data-[collapsible=icon]:hidden min-w-0">
            <span className="text-sm font-bold tracking-tight text-foreground truncate">
              Stärke
            </span>
            <span className="text-[10px] text-muted-foreground truncate">
              {profile?.gymName ? profile.gymName : "Forged in Strength · v0.1"}
            </span>
          </div>
        </div>
      </SidebarHeader>

      {/* Sidebar Content */}
      <SidebarContent>
        {/* Main Navigation Group */}
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Dashboard / Overview */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "overview"}
                  onClick={() => handleTabClick("overview")}
                  tooltip="Dashboard Overview"
                >
                  <LayoutDashboard className="size-4" />
                  <span>Overview</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Workouts */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "workouts"}
                  onClick={() => handleTabClick("workouts")}
                  tooltip="Workout History & Log"
                >
                  <Dumbbell className="size-4" />
                  <span>Workouts</span>
                  {totalWorkouts > 0 && (
                    <SidebarMenuBadge>{totalWorkouts}</SidebarMenuBadge>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Routines */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "routines"}
                  onClick={() => handleTabClick("routines")}
                  tooltip="Routine Splits & Templates"
                >
                  <CalendarDays className="size-4" />
                  <span>Routines</span>
                  {totalRoutines > 0 && (
                    <SidebarMenuBadge>{totalRoutines}</SidebarMenuBadge>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Exercise Library */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "exercises"}
                  onClick={() => handleTabClick("exercises")}
                  tooltip="Exercise Library"
                >
                  <BookOpen className="size-4" />
                  <span>Exercises</span>
                  {totalExercises > 0 && (
                    <SidebarMenuBadge>{totalExercises}</SidebarMenuBadge>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Food Log */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "food-log"}
                  onClick={() => handleTabClick("food-log")}
                  tooltip="Food & Nutrition Log"
                >
                  <UtensilsCrossed className="size-4" />
                  <span>Food Log</span>
                  {todayMealsCount > 0 && (
                    <SidebarMenuBadge>{todayMealsCount}</SidebarMenuBadge>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Analysis & Statistics */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "analysis"}
                  onClick={() => handleTabClick("analysis")}
                  tooltip="Deep Analytics & Body Stats"
                >
                  <LineChart className="size-4" />
                  <span>Analysis</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Calculators */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "calculators"}
                  onClick={() => handleTabClick("calculators")}
                  tooltip="Fitness & Calorie Calculators"
                >
                  <Calculator className="size-4" />
                  <span>Calculators</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Quick Workout CTA */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Quick Actions</SidebarGroupLabel>
          <SidebarGroupContent className="px-2 pt-1">
            <NewWorkoutDialog
              trigger={
                <Button className="w-full justify-start gap-2 text-xs font-medium h-8">
                  <Plus className="size-3.5" />
                  Quick Log Workout
                </Button>
              }
            />
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="group-data-[collapsible=icon]:hidden" />

        {/* Preferences / Settings Group */}
        <SidebarGroup>
          <SidebarGroupLabel>Account</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === "profile"}
                  onClick={() => handleTabClick("profile")}
                  tooltip="Profile & Settings"
                >
                  <Settings className="size-4" />
                  <span>Settings & Profile</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Sidebar Footer */}
      <SidebarFooter className="border-t p-2">
        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
          <div
            onClick={() => handleTabClick("profile")}
            className="flex items-center gap-2.5 overflow-hidden cursor-pointer hover:opacity-80 transition-opacity min-w-0"
          >
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
              {profile?.firstName?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="flex flex-col truncate group-data-[collapsible=icon]:hidden min-w-0">
              <span className="text-xs font-medium truncate text-foreground">
                {profile?.firstName || "Athlete"}
              </span>
              {profile?.gymName ? (
                <span className="text-[10px] text-muted-foreground truncate">
                  {profile.gymName}
                </span>
              ) : null}
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="text-muted-foreground hover:text-foreground group-data-[collapsible=icon]:hidden"
            title="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="size-3.5" />
            ) : (
              <Moon className="size-3.5" />
            )}
          </Button>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
