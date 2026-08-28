"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Dumbbell,
  Calendar,
  UtensilsCrossed,
  BookOpen,
  LineChart,
  Calculator,
  Settings,
  Plus,
  Scale,
  Trophy,
  X,
  Ellipsis,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { NewWorkoutDialog } from "./new-workout-dialog";
import { MealItemDialog } from "./meal-item-dialog";
import { BodyMetricDialog } from "./body-metric-dialog";
import { useStarke } from "@/hooks/use-starke";
import { todayKey } from "@/lib/utils";
import type { FoodItem, FoodLogDay } from "@/lib/types";

interface MobileBottomNavProps {
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export function MobileBottomNav({
  activeTab,
  setActiveTab,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isQuickMealOpen, setIsQuickMealOpen] = useState(false);
  const [isBodyMetricOpen, setIsBodyMetricOpen] = useState(false);
  const { data, replaceData } = useStarke();

  const isTabActive = (route: string, tabName: string) => {
    if (activeTab) return activeTab === tabName;
    if (route === "/") return pathname === "/";
    return pathname.startsWith(route);
  };

  const handleTabChange = (route: string, tabName: string) => {
    if (setActiveTab) {
      setActiveTab(tabName);
    }
    router.push(route);
    setIsMoreOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveMealItem = (item: FoodItem) => {
    const today = todayKey();
    const logs = data.foodLogs || [];
    const todayLogIndex = logs.findIndex((l) => l.date === today);

    let updatedDay: FoodLogDay;

    if (todayLogIndex >= 0) {
      const existing = logs[todayLogIndex];
      const meals = existing.meals || [];
      const defaultMealIndex = meals.findIndex(
        (m) =>
          m.name.toLowerCase() === "snacks" ||
          m.name.toLowerCase() === "quick log",
      );

      let updatedMeals;
      if (defaultMealIndex >= 0) {
        const targetMeal = meals[defaultMealIndex];
        updatedMeals = meals.map((m, idx) =>
          idx === defaultMealIndex ? { ...m, items: [...m.items, item] } : m,
        );
      } else {
        const newMeal = {
          id: `meal-${Date.now()}`,
          name: "Quick Log",
          time: new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }),
          tags: ["Quick"],
          items: [item],
        };
        updatedMeals = [...meals, newMeal];
      }

      updatedDay = {
        ...existing,
        meals: updatedMeals,
      };
    } else {
      updatedDay = {
        id: `day-${Date.now()}`,
        date: today,
        meals: [
          {
            id: `meal-${Date.now()}`,
            name: "Quick Log",
            time: new Date().toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            }),
            tags: ["Quick"],
            items: [item],
          },
        ],
      };
    }

    const updatedLogs =
      todayLogIndex >= 0
        ? logs.map((l, idx) => (idx === todayLogIndex ? updatedDay : l))
        : [updatedDay, ...logs];

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  const isMoreActive =
    isTabActive("/programs", "programs") ||
    isTabActive("/exercises", "exercises") ||
    isTabActive("/analysis", "analysis") ||
    isTabActive("/calculators", "calculators") ||
    isTabActive("/profile", "profile");

  return (
    <>
      {/* Duolingo / Apple Pay Style Fixed Bottom Navigation Bar */}
      <nav
        data-tour="mobile-nav"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 px-2 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.12)] pb-[max(0.6rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 items-center justify-around gap-1">
          {/* 1. Home / Overview */}
          <button
            type="button"
            onClick={() => handleTabChange("/", "overview")}
            className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              isTabActive("/", "overview")
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div
              className={`flex items-center justify-center size-8 rounded-lg transition-transform ${
                isTabActive("/", "overview") ? "bg-primary/15 scale-105" : ""
              }`}
            >
              <LayoutDashboard className="size-4.5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-medium">
              Home
            </span>
          </button>

          {/* 2. Workouts */}
          <button
            type="button"
            onClick={() => handleTabChange("/workouts", "workouts")}
            className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              isTabActive("/workouts", "workouts")
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div
              className={`flex items-center justify-center size-8 rounded-lg transition-transform ${
                isTabActive("/workouts", "workouts") ? "bg-primary/15 scale-105" : ""
              }`}
            >
              <Dumbbell className="size-4.5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-medium">
              Workouts
            </span>
          </button>

          {/* 3. Routines */}
          <button
            type="button"
            onClick={() => handleTabChange("/routines", "routines")}
            className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              isTabActive("/routines", "routines")
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div
              className={`flex items-center justify-center size-8 rounded-lg transition-transform ${
                isTabActive("/routines", "routines") ? "bg-primary/15 scale-105" : ""
              }`}
            >
              <Calendar className="size-4.5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-medium">
              Routines
            </span>
          </button>

          {/* 4. Food Log */}
          <button
            type="button"
            onClick={() => handleTabChange("/food-log", "food-log")}
            className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              isTabActive("/food-log", "food-log")
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div
              className={`flex items-center justify-center size-8 rounded-lg transition-transform ${
                isTabActive("/food-log", "food-log") ? "bg-primary/15 scale-105" : ""
              }`}
            >
              <UtensilsCrossed className="size-4.5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-medium">
              Food
            </span>
          </button>

          {/* 5. More Menu Sheet */}
          <button
            data-tour="mobile-more"
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              isMoreActive
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div
              className={`flex items-center justify-center size-8 rounded-lg transition-transform ${
                isMoreActive ? "bg-primary/15 scale-105" : ""
              }`}
            >
              <Ellipsis className="size-4.5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-medium">
              More
            </span>
          </button>
        </div>
      </nav>

      {/* "More" Slide-up Native App Sheet */}
      <Dialog open={isMoreOpen} onOpenChange={setIsMoreOpen}>
        <DialogContent
          showCloseButton={false}
          className="!fixed !bottom-0 !inset-x-0 !top-auto !left-0 !right-0 !translate-x-0 !translate-y-0 !max-w-none !w-full rounded-t-3xl border-t bg-card p-5 max-h-[85vh] overflow-y-auto z-50 animate-in slide-in-from-bottom duration-250 shadow-2xl sm:hidden"
        >
          {/* Top handle bar */}
          <div className="mx-auto h-1.5 w-12 rounded-full bg-muted-foreground/25 mb-3" />

          <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b border-border/50">
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Explore Stärke
              </DialogTitle>
              <DialogDescription className="text-xs">
                All features, analytics, and shortcuts in one place.
              </DialogDescription>
            </div>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setIsMoreOpen(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </Button>
          </DialogHeader>

          {/* Quick Actions Bar */}
          <div className="py-2.5 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              ⚡ Quick Loggers
            </span>
            <div className="grid grid-cols-3 gap-2">
              <NewWorkoutDialog
                trigger={
                  <button
                    type="button"
                    onClick={() => setIsMoreOpen(false)}
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl border bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-center"
                  >
                    <Plus className="size-5 mb-1" />
                    <span className="text-[10px] font-semibold">Workout</span>
                  </button>
                }
              />

              <button
                type="button"
                onClick={() => {
                  setIsMoreOpen(false);
                  setIsQuickMealOpen(true);
                }}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl border bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors text-center"
              >
                <UtensilsCrossed className="size-5 mb-1" />
                <span className="text-[10px] font-semibold">Meal Item</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMoreOpen(false);
                  setIsBodyMetricOpen(true);
                }}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl border bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-colors text-center"
              >
                <Scale className="size-5 mb-1" />
                <span className="text-[10px] font-semibold">Body Stats</span>
              </button>
            </div>
          </div>

          {/* Core Feature Navigation Grid */}
          <div className="py-2 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              📱 Views & Tools
            </span>
            <div className="grid grid-cols-2 gap-2">
              {/* Programs */}
              <button
                type="button"
                onClick={() => handleTabChange("/programs", "programs")}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                  isTabActive("/programs", "programs")
                    ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                    : "bg-muted/15 hover:bg-muted/30 text-foreground"
                }`}
              >
                <div
                  className={`size-8 rounded-lg flex items-center justify-center ${
                    isTabActive("/programs", "programs")
                      ? "bg-white/20 text-white"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <Trophy className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Programs</p>
                  <p
                    className={`text-[10px] ${isTabActive("/programs", "programs") ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                  >
                    Periodization Plans
                  </p>
                </div>
              </button>

              {/* Exercise Library */}
              <button
                type="button"
                onClick={() => handleTabChange("/exercises", "exercises")}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                  isTabActive("/exercises", "exercises")
                    ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                    : "bg-muted/15 hover:bg-muted/30 text-foreground"
                }`}
              >
                <div
                  className={`size-8 rounded-lg flex items-center justify-center ${
                    isTabActive("/exercises", "exercises")
                      ? "bg-white/20 text-white"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <BookOpen className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Exercises</p>
                  <p
                    className={`text-[10px] ${isTabActive("/exercises", "exercises") ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                  >
                    870+ Movements
                  </p>
                </div>
              </button>

              {/* Deep Analytics */}
              <button
                type="button"
                onClick={() => handleTabChange("/analysis", "analysis")}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                  isTabActive("/analysis", "analysis")
                    ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                    : "bg-muted/15 hover:bg-muted/30 text-foreground"
                }`}
              >
                <div
                  className={`size-8 rounded-lg flex items-center justify-center ${
                    isTabActive("/analysis", "analysis")
                      ? "bg-white/20 text-white"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <LineChart className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Analytics</p>
                  <p
                    className={`text-[10px] ${isTabActive("/analysis", "analysis") ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                  >
                    Volume & Muscles
                  </p>
                </div>
              </button>

              {/* Health Calculators */}
              <button
                type="button"
                onClick={() => handleTabChange("/calculators", "calculators")}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                  isTabActive("/calculators", "calculators")
                    ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                    : "bg-muted/15 hover:bg-muted/30 text-foreground"
                }`}
              >
                <div
                  className={`size-8 rounded-lg flex items-center justify-center ${
                    isTabActive("/calculators", "calculators")
                      ? "bg-white/20 text-white"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <Calculator className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Calculators</p>
                  <p
                    className={`text-[10px] ${isTabActive("/calculators", "calculators") ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                  >
                    TDEE, BMI & 1RM
                  </p>
                </div>
              </button>

              {/* Settings & Profile */}
              <button
                type="button"
                onClick={() => handleTabChange("/profile", "profile")}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                  isTabActive("/profile", "profile") || isTabActive("/settings", "settings")
                    ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                    : "bg-muted/15 hover:bg-muted/30 text-foreground"
                }`}
              >
                <div
                  className={`size-8 rounded-lg flex items-center justify-center ${
                    isTabActive("/profile", "profile") || isTabActive("/settings", "settings")
                      ? "bg-white/20 text-white"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <Settings className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Settings</p>
                  <p
                    className={`text-[10px] ${isTabActive("/profile", "profile") || isTabActive("/settings", "settings") ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                  >
                    Profile & Backups
                  </p>
                </div>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Quick Meal Dialog Trigger */}
      <MealItemDialog
        open={isQuickMealOpen}
        onOpenChange={setIsQuickMealOpen}
        mealName="Quick Log"
        onSaveItem={handleSaveMealItem}
      />

      {/* Quick Body Metric Dialog Trigger */}
      <BodyMetricDialog
        open={isBodyMetricOpen}
        onOpenChange={setIsBodyMetricOpen}
      />
    </>
  );
}
