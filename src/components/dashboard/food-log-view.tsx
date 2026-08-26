"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Droplet,
  Edit2,
  Flame,
  Plus,
  Trash2,
  TrendingUp,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId, todayKey } from "@/lib/utils";
import { PRESET_MEAL_TAGS } from "@/lib/starter-foods";
import type { FoodItem, FoodLogDay, LoggedMeal } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MealEditorDialog } from "./meal-editor-dialog";
import { MealItemDialog } from "./meal-item-dialog";
import { SavedFoodsDialog } from "./saved-foods-dialog";

export function FoodLogView() {
  const { data, replaceData } = useIronForge();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey());
  const [activeTab, setActiveTab] = useState<"daily" | "analytics">("daily");

  // Dialog States
  const [isMealEditorOpen, setIsMealEditorOpen] = useState(false);
  const [mealToEdit, setMealToEdit] = useState<LoggedMeal | null>(null);

  const [isItemEditorOpen, setIsItemEditorOpen] = useState(false);
  const [activeMealForFood, setActiveMealForFood] = useState<LoggedMeal | null>(
    null,
  );
  const [itemToEdit, setItemToEdit] = useState<FoodItem | null>(null);

  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // Nutrition goals
  const goals = useMemo(() => {
    return (
      data.profile?.nutritionGoals || {
        targetCalories: 2200,
        targetProtein: 150,
        targetCarbs: 220,
        targetFat: 65,
        targetWaterMl: 3000,
      }
    );
  }, [data.profile?.nutritionGoals]);

  const foodLogs = useMemo(() => {
    return data.foodLogs || [];
  }, [data.foodLogs]);

  // Current day's food log
  const currentDayLog = useMemo(() => {
    return (
      foodLogs.find((d) => d.date === selectedDate) || {
        id: `food_day_${selectedDate}`,
        date: selectedDate,
        meals: [],
        waterMl: 0,
      }
    );
  }, [foodLogs, selectedDate]);

  // Date Navigation Helpers
  const handleShiftDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    const newKey = current.toISOString().slice(0, 10);
    setSelectedDate(newKey);
  };

  const formattedDateString = useMemo(() => {
    const d = new Date(selectedDate);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedDate]);

  const isToday = selectedDate === todayKey();

  // Daily Totals Calculation
  const dailyTotals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let fiber = 0;

    currentDayLog.meals.forEach((meal) => {
      meal.items.forEach((item) => {
        calories += item.calories || 0;
        protein += item.protein || 0;
        carbs += item.carbs || 0;
        fat += item.fat || 0;
        fiber += item.fiber || 0;
      });
    });

    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: Math.round(fiber * 10) / 10,
    };
  }, [currentDayLog]);

  // Water tracking
  const handleAddWater = (amountMl: number) => {
    const newWater = Math.max(0, (currentDayLog.waterMl || 0) + amountMl);
    const updatedDay: FoodLogDay = {
      ...currentDayLog,
      waterMl: newWater,
    };

    const exists = foodLogs.some((d) => d.date === selectedDate);
    const updatedLogs = exists
      ? foodLogs.map((d) => (d.date === selectedDate ? updatedDay : d))
      : [updatedDay, ...foodLogs];

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  // Save or Update Meal
  const handleSaveMeal = (meal: LoggedMeal) => {
    const existingIndex = currentDayLog.meals.findIndex(
      (m) => m.id === meal.id,
    );
    let updatedMeals: LoggedMeal[];

    if (existingIndex >= 0) {
      updatedMeals = currentDayLog.meals.map((m) =>
        m.id === meal.id ? { ...meal, items: m.items } : m,
      );
    } else {
      updatedMeals = [...currentDayLog.meals, meal];
    }

    // Sort by time
    updatedMeals.sort((a, b) => a.time.localeCompare(b.time));

    const updatedDay: FoodLogDay = {
      ...currentDayLog,
      meals: updatedMeals,
    };

    const exists = foodLogs.some((d) => d.date === selectedDate);
    const updatedLogs = exists
      ? foodLogs.map((d) => (d.date === selectedDate ? updatedDay : d))
      : [updatedDay, ...foodLogs];

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  // Delete Meal
  const handleDeleteMeal = (mealId: string) => {
    const updatedMeals = currentDayLog.meals.filter((m) => m.id !== mealId);
    const updatedDay: FoodLogDay = {
      ...currentDayLog,
      meals: updatedMeals,
    };

    const updatedLogs = foodLogs.map((d) =>
      d.date === selectedDate ? updatedDay : d,
    );

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  // Duplicate Meal to Today / Next Day
  const handleDuplicateMeal = (meal: LoggedMeal) => {
    const duplicated: LoggedMeal = {
      ...meal,
      id: createId("meal"),
      name: `${meal.name} (Copy)`,
      items: meal.items.map((i) => ({ ...i, id: createId("fitem") })),
    };

    const updatedDay: FoodLogDay = {
      ...currentDayLog,
      meals: [...currentDayLog.meals, duplicated],
    };

    const exists = foodLogs.some((d) => d.date === selectedDate);
    const updatedLogs = exists
      ? foodLogs.map((d) => (d.date === selectedDate ? updatedDay : d))
      : [updatedDay, ...foodLogs];

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  // Save Food Item inside Meal
  const handleSaveFoodItem = (savedItem: FoodItem) => {
    if (!activeMealForFood) return;

    const meal = currentDayLog.meals.find((m) => m.id === activeMealForFood.id);
    if (!meal) return;

    const itemExists = meal.items.some((i) => i.id === savedItem.id);
    const updatedItems = itemExists
      ? meal.items.map((i) => (i.id === savedItem.id ? savedItem : i))
      : [...meal.items, savedItem];

    const updatedMeal: LoggedMeal = {
      ...meal,
      items: updatedItems,
    };

    const updatedMeals = currentDayLog.meals.map((m) =>
      m.id === updatedMeal.id ? updatedMeal : m,
    );

    const updatedDay: FoodLogDay = {
      ...currentDayLog,
      meals: updatedMeals,
    };

    const exists = foodLogs.some((d) => d.date === selectedDate);
    const updatedLogs = exists
      ? foodLogs.map((d) => (d.date === selectedDate ? updatedDay : d))
      : [updatedDay, ...foodLogs];

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  // Delete Food Item from Meal
  const handleDeleteFoodItem = (mealId: string, itemId: string) => {
    const meal = currentDayLog.meals.find((m) => m.id === mealId);
    if (!meal) return;

    const updatedMeal: LoggedMeal = {
      ...meal,
      items: meal.items.filter((i) => i.id !== itemId),
    };

    const updatedMeals = currentDayLog.meals.map((m) =>
      m.id === updatedMeal.id ? updatedMeal : m,
    );

    const updatedDay: FoodLogDay = {
      ...currentDayLog,
      meals: updatedMeals,
    };

    const updatedLogs = foodLogs.map((d) =>
      d.date === selectedDate ? updatedDay : d,
    );

    replaceData({
      ...data,
      foodLogs: updatedLogs,
    });
  };

  // 7-Day Chart Analytics Data
  const weeklyAnalyticsData = useMemo(() => {
    const result = [];
    const base = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });

      const log = foodLogs.find((l) => l.date === dateStr);
      let cal = 0;
      let p = 0;
      let c = 0;
      let f = 0;

      if (log) {
        log.meals.forEach((m) => {
          m.items.forEach((item) => {
            cal += item.calories || 0;
            p += item.protein || 0;
            c += item.carbs || 0;
            f += item.fat || 0;
          });
        });
      }

      result.push({
        day: dayLabel,
        date: dateStr,
        calories: Math.round(cal),
        targetCalories: goals.targetCalories,
        protein: Math.round(p),
        targetProtein: goals.targetProtein,
        carbs: Math.round(c),
        fat: Math.round(f),
      });
    }
    return result;
  }, [foodLogs, goals]);

  // Macro progress percentages
  const calPercent = Math.min(
    100,
    Math.round((dailyTotals.calories / (goals.targetCalories || 1)) * 100),
  );
  const proteinPercent = Math.min(
    100,
    Math.round((dailyTotals.protein / (goals.targetProtein || 1)) * 100),
  );
  const carbsPercent = Math.min(
    100,
    Math.round((dailyTotals.carbs / (goals.targetCarbs || 1)) * 100),
  );
  const fatPercent = Math.min(
    100,
    Math.round((dailyTotals.fat / (goals.targetFat || 1)) * 100),
  );

  const remainingCalories = goals.targetCalories - dailyTotals.calories;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header & Day Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <UtensilsCrossed className="size-6 text-primary" />
            Food & Nutrition Log
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Track daily meals, macros, calories, portions, and dietary
            adherence.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Day Switcher Controls */}
          <div className="flex items-center rounded-lg border bg-card p-1 shadow-2xs">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => handleShiftDate(-1)}
              title="Previous Day"
            >
              <ChevronLeft className="size-3.5" />
            </Button>

            <Popover>
              <PopoverTrigger>
                <div
                  role="button"
                  tabIndex={0}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold hover:bg-muted/60 rounded-md transition-colors cursor-pointer"
                >
                  <CalendarIcon className="size-3.5 text-primary" />
                  <span>{formattedDateString}</span>
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="center">
                <Calendar
                  mode="single"
                  selected={new Date(selectedDate)}
                  onSelect={(date) => {
                    if (date) {
                      setSelectedDate(date.toISOString().slice(0, 10));
                    }
                  }}
                />
              </PopoverContent>
            </Popover>

            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => handleShiftDate(1)}
              title="Next Day"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>

          {!isToday && (
            <Button
              variant="outline"
              size="xs"
              onClick={() => setSelectedDate(todayKey())}
              className="text-xs"
            >
              Today
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsLibraryOpen(true)}
            className="gap-1.5 text-xs font-medium"
          >
            <BookOpen className="size-3.5" />
            Food Library
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setMealToEdit(null);
              setIsMealEditorOpen(true);
            }}
            className="gap-1.5 text-xs font-medium"
          >
            <Plus className="size-3.5" />+ Log Meal
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "daily" | "analytics")}
        className="w-full"
      >
        <TabsList className="grid grid-cols-2 max-w-xs h-8">
          <TabsTrigger value="daily" className="text-xs font-medium gap-1.5">
            <Utensils className="size-3.5" />
            Daily Meal Log
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="text-xs font-medium gap-1.5"
          >
            <TrendingUp className="size-3.5" />
            Trends & Analytics
          </TabsTrigger>
        </TabsList>

        {/* DAILY MEALS TAB */}
        <TabsContent value="daily" className="space-y-6 pt-2">
          {/* Top Macro Target Hero Card */}
          <Card className="rounded-xl border bg-card/60 backdrop-blur-xs shadow-xs overflow-hidden">
            <CardHeader className="border-b pb-3 bg-muted/10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="size-4 text-orange-500" />
                  <CardTitle className="text-sm font-bold text-foreground">
                    Daily Nutrition Summary & Target
                  </CardTitle>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-muted-foreground">
                    Target:{" "}
                    <span className="font-bold text-foreground">
                      {goals.targetCalories} kcal
                    </span>
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">
                    Remaining:{" "}
                    <span
                      className={`font-bold font-mono ${
                        remainingCalories < 0
                          ? "text-rose-500"
                          : "text-emerald-500"
                      }`}
                    >
                      {remainingCalories} kcal
                    </span>
                  </span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Calories Highlight Card */}
                <div className="rounded-xl border bg-gradient-to-br from-orange-500/10 via-background to-background p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-orange-500 flex items-center gap-1">
                      <Flame className="size-3.5" />
                      Calories
                    </span>
                    <span className="font-mono font-bold text-foreground">
                      {calPercent}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black tracking-tight text-foreground font-mono">
                        {dailyTotals.calories}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / {goals.targetCalories} kcal
                      </span>
                    </div>
                    <Progress
                      value={calPercent}
                      className="h-2 bg-orange-500/20"
                    />
                  </div>
                </div>

                {/* Protein */}
                <div className="rounded-xl border bg-gradient-to-br from-blue-500/10 via-background to-background p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-blue-500">Protein</span>
                    <span className="font-mono font-bold text-foreground">
                      {proteinPercent}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black tracking-tight text-foreground font-mono">
                        {dailyTotals.protein}g
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / {goals.targetProtein}g
                      </span>
                    </div>
                    <Progress
                      value={proteinPercent}
                      className="h-2 bg-blue-500/20"
                    />
                  </div>
                </div>

                {/* Carbs */}
                <div className="rounded-xl border bg-gradient-to-br from-amber-500/10 via-background to-background p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-500">Carbs</span>
                    <span className="font-mono font-bold text-foreground">
                      {carbsPercent}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black tracking-tight text-foreground font-mono">
                        {dailyTotals.carbs}g
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / {goals.targetCarbs}g
                      </span>
                    </div>
                    <Progress
                      value={carbsPercent}
                      className="h-2 bg-amber-500/20"
                    />
                  </div>
                </div>

                {/* Fat */}
                <div className="rounded-xl border bg-gradient-to-br from-rose-500/10 via-background to-background p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-rose-500">Fats</span>
                    <span className="font-mono font-bold text-foreground">
                      {fatPercent}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black tracking-tight text-foreground font-mono">
                        {dailyTotals.fat}g
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / {goals.targetFat}g
                      </span>
                    </div>
                    <Progress
                      value={fatPercent}
                      className="h-2 bg-rose-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Water Tracking Row */}
              <div className="rounded-xl border bg-cyan-500/5 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-cyan-500/20 text-cyan-600 flex items-center justify-center">
                    <Droplet className="size-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Hydration & Water Intake: {currentDayLog.waterMl || 0} /{" "}
                      {goals.targetWaterMl || 3000} ml
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Optimal hydration boosts muscle endurance and nutrient
                      uptake.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => handleAddWater(250)}
                    className="text-xs"
                  >
                    +250 ml
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => handleAddWater(500)}
                    className="text-xs font-semibold text-cyan-600 border-cyan-500/30"
                  >
                    +500 ml
                  </Button>
                  {(currentDayLog.waterMl || 0) > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => handleAddWater(-250)}
                      className="text-[10px] text-muted-foreground"
                    >
                      -250 ml
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Meals List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Utensils className="size-4 text-primary" />
                Meals for {formattedDateString} ({currentDayLog.meals.length})
              </h3>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMealToEdit(null);
                    setIsMealEditorOpen(true);
                  }}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Plus className="size-3.5" />
                  Add Meal
                </Button>
              </div>
            </div>

            {currentDayLog.meals.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-14 text-center bg-card/40">
                <UtensilsCrossed className="size-10 text-muted-foreground/40 mb-3" />
                <h4 className="text-sm font-bold text-foreground">
                  No meals logged for this day
                </h4>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                  Start by logging your breakfast, post-workout shake, lunch, or
                  snack to calculate macros.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setMealToEdit(null);
                    setIsMealEditorOpen(true);
                  }}
                  className="mt-4 gap-1.5 text-xs font-medium"
                >
                  <Plus className="size-3.5" />
                  Log First Meal
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {currentDayLog.meals.map((meal) => {
                  // Calculate meal totals
                  let mCal = 0;
                  let mP = 0;
                  let mC = 0;
                  let mF = 0;

                  meal.items.forEach((item) => {
                    mCal += item.calories || 0;
                    mP += item.protein || 0;
                    mC += item.carbs || 0;
                    mF += item.fat || 0;
                  });

                  return (
                    <Card
                      key={meal.id}
                      className="rounded-xl border bg-card shadow-xs overflow-hidden transition-all hover:border-foreground/20"
                    >
                      {/* Meal Card Header */}
                      <CardHeader className="border-b bg-muted/10 p-3.5 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-foreground">
                                {meal.name}
                              </span>

                              <Badge
                                variant="outline"
                                className="text-[10px] py-0 font-mono gap-1"
                              >
                                <Clock className="size-2.5 text-primary" />
                                {meal.time}
                              </Badge>

                              {meal.tags.map((tagKey) => {
                                const preset = PRESET_MEAL_TAGS.find(
                                  (p) => p.key === tagKey,
                                );
                                return (
                                  <Badge
                                    key={tagKey}
                                    className={`text-[9px] py-0 px-1.5 capitalize font-medium ${
                                      preset?.color ||
                                      "bg-primary/20 text-primary border-primary/30"
                                    }`}
                                  >
                                    {preset?.label || `#${tagKey}`}
                                  </Badge>
                                );
                              })}
                            </div>

                            {meal.notes && (
                              <p className="text-xs text-muted-foreground italic">
                                &ldquo;{meal.notes}&rdquo;
                              </p>
                            )}
                          </div>

                          {/* Meal Macro Totals & Actions */}
                          <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 border-t sm:border-t-0">
                            <div className="text-left sm:text-right space-y-0.5">
                              <span className="text-xs font-bold text-foreground font-mono block">
                                {Math.round(mCal)} kcal
                              </span>
                              <span className="text-[10px] text-muted-foreground block font-medium">
                                <span className="text-blue-500 font-semibold">
                                  P: {Math.round(mP * 10) / 10}g
                                </span>{" "}
                                ·{" "}
                                <span className="text-amber-500 font-semibold">
                                  C: {Math.round(mC * 10) / 10}g
                                </span>{" "}
                                ·{" "}
                                <span className="text-rose-500 font-semibold">
                                  F: {Math.round(mF * 10) / 10}g
                                </span>
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => handleDuplicateMeal(meal)}
                                title="Duplicate Meal"
                                className="text-muted-foreground hover:text-foreground"
                              >
                                <Copy className="size-3.5" />
                              </Button>

                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => {
                                  setMealToEdit(meal);
                                  setIsMealEditorOpen(true);
                                }}
                                title="Edit Meal"
                                className="text-muted-foreground hover:text-foreground"
                              >
                                <Edit2 className="size-3.5" />
                              </Button>

                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => handleDeleteMeal(meal.id)}
                                title="Delete Meal"
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardHeader>

                      {/* Food Items Inside Meal */}
                      <CardContent className="p-3 sm:p-4 space-y-3">
                        {meal.items.length === 0 ? (
                          <div className="py-5 text-center text-xs text-muted-foreground">
                            No foods added to this meal yet.
                          </div>
                        ) : (
                          <div className="divide-y rounded-lg border bg-background overflow-hidden">
                            {meal.items.map((item) => {
                              const totalGrams =
                                Math.round(
                                  item.servingSize * item.servings * 10,
                                ) / 10;

                              return (
                                <div
                                  key={item.id}
                                  className="p-2.5 sm:p-3 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
                                >
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-semibold text-xs text-foreground truncate">
                                        {item.name}
                                      </span>
                                      {item.brand && (
                                        <span className="text-[10px] text-muted-foreground">
                                          ({item.brand})
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                      {item.servings} × {item.servingSize}
                                      {item.servingUnit} ({totalGrams}
                                      {item.servingUnit}) ·{" "}
                                      <span className="font-semibold text-foreground">
                                        {item.calories} kcal
                                      </span>{" "}
                                      · P: {item.protein}g · C: {item.carbs}g ·
                                      F: {item.fat}g
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-xs"
                                      onClick={() => {
                                        setActiveMealForFood(meal);
                                        setItemToEdit(item);
                                        setIsItemEditorOpen(true);
                                      }}
                                      className="text-muted-foreground hover:text-foreground"
                                    >
                                      <Edit2 className="size-3" />
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-xs"
                                      onClick={() =>
                                        handleDeleteFoodItem(meal.id, item.id)
                                      }
                                      className="text-muted-foreground hover:text-destructive"
                                    >
                                      <Trash2 className="size-3" />
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Add Food to Meal Trigger */}
                        <div className="pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setActiveMealForFood(meal);
                              setItemToEdit(null);
                              setIsItemEditorOpen(true);
                            }}
                            className="gap-1.5 text-xs w-full sm:w-auto font-medium"
                          >
                            <Plus className="size-3" />
                            Add Food to {meal.name}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ANALYTICS & TRENDS TAB */}
        <TabsContent value="analytics" className="space-y-6 pt-2">
          {/* Weekly Calorie & Protein Chart */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" />
                7-Day Caloric Intake & Protein Consistency
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyAnalyticsData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
                    />
                    <Bar
                      dataKey="calories"
                      name="Calories (kcal)"
                      fill="#f97316"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="protein"
                      name="Protein (g)"
                      fill="#3b82f6"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="rounded-xl border bg-card p-4 space-y-1">
              <span className="text-xs text-muted-foreground font-medium">
                7-Day Avg Daily Calories
              </span>
              <div className="text-xl font-bold font-mono text-foreground">
                {Math.round(
                  weeklyAnalyticsData.reduce((acc, d) => acc + d.calories, 0) /
                    7,
                )}{" "}
                kcal
              </div>
            </Card>

            <Card className="rounded-xl border bg-card p-4 space-y-1">
              <span className="text-xs text-muted-foreground font-medium">
                7-Day Avg Daily Protein
              </span>
              <div className="text-xl font-bold font-mono text-blue-500">
                {Math.round(
                  weeklyAnalyticsData.reduce((acc, d) => acc + d.protein, 0) /
                    7,
                )}
                g
              </div>
            </Card>

            <Card className="rounded-xl border bg-card p-4 space-y-1">
              <span className="text-xs text-muted-foreground font-medium">
                Total Days Logged
              </span>
              <div className="text-xl font-bold font-mono text-foreground">
                {foodLogs.length} days
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <MealEditorDialog
        open={isMealEditorOpen}
        onOpenChange={setIsMealEditorOpen}
        mealToEdit={mealToEdit}
        onSaveMeal={handleSaveMeal}
      />

      <MealItemDialog
        open={isItemEditorOpen}
        onOpenChange={setIsItemEditorOpen}
        mealName={activeMealForFood?.name || "Meal"}
        itemToEdit={itemToEdit}
        onSaveItem={handleSaveFoodItem}
      />

      <SavedFoodsDialog open={isLibraryOpen} onOpenChange={setIsLibraryOpen} />
    </div>
  );
}
