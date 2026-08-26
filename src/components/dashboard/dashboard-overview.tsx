"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { GOAL_OPTIONS } from "@/lib/constants";
import { formatDate, kgToLb } from "@/lib/utils";
import type { DayOfWeek, Goal } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NewWorkoutDialog } from "./new-workout-dialog";
import { NewExerciseDialog } from "./new-exercise-dialog";
import { ActivityHeatmap } from "./activity-heatmap";

interface DashboardOverviewProps {
  onNavigateTab: (tab: string) => void;
}

const DAYS_OF_WEEK_ORDER: { key: DayOfWeek; label: string; short: string }[] = [
  { key: "monday", label: "Monday", short: "Mon" },
  { key: "tuesday", label: "Tuesday", short: "Tue" },
  { key: "wednesday", label: "Wednesday", short: "Wed" },
  { key: "thursday", label: "Thursday", short: "Thu" },
  { key: "friday", label: "Friday", short: "Fri" },
  { key: "saturday", label: "Saturday", short: "Sat" },
  { key: "sunday", label: "Sunday", short: "Sun" },
];

export function DashboardOverview({ onNavigateTab }: DashboardOverviewProps) {
  const { data } = useIronForge();
  const profile = data.profile;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  const [activeSessionToStart, setActiveSessionToStart] = useState<{
    routineId: string;
    routineDayId: string;
    dayName: string;
    routineName: string;
  } | null>(null);

  // Time-based greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  // Today's day of week
  const todayDayOfWeek = useMemo<DayOfWeek>(() => {
    const dayIndex = new Date().getDay(); // 0 is Sunday, 1 is Monday...
    const map: DayOfWeek[] = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ];
    return map[dayIndex];
  }, []);

  // Active routine and today's scheduled day
  const todayScheduleInfo = useMemo(() => {
    const activeRoutine =
      data.routines.find((r) => r.isActive) || data.routines[0] || null;

    if (!activeRoutine) return null;

    const assignedDayId = activeRoutine.schedule?.[todayDayOfWeek];
    const assignedDay = assignedDayId
      ? activeRoutine.days.find((d) => d.id === assignedDayId) || null
      : null;

    const isRest = activeRoutine.schedule && !assignedDayId;

    return {
      routine: activeRoutine,
      day: assignedDay,
      isRest,
    };
  }, [data.routines, todayDayOfWeek]);

  // Total volume and stats
  const stats = useMemo(() => {
    const workouts = data.workouts || [];
    const totalWorkouts = workouts.length;

    // Filter for this week's workouts
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const thisWeekWorkouts = workouts.filter((w) => {
      const wDate = new Date(w.date);
      return wDate >= startOfWeek;
    }).length;

    // Calculate total lifted volume (kg or lb)
    let totalVolume = 0;
    workouts.forEach((w) => {
      w.exercises.forEach((ex) => {
        ex.sets.forEach((s) => {
          if (s.completed && s.weight && s.reps) {
            totalVolume += s.weight * s.reps;
          }
        });
      });
    });

    const displayWeight = profile?.weight
      ? profile.unitSystem === "imperial"
        ? Math.round(kgToLb(profile.weight))
        : profile.weight
      : null;

    const displayGoalWeight = profile?.goalWeight
      ? profile.unitSystem === "imperial"
        ? Math.round(kgToLb(profile.goalWeight))
        : profile.goalWeight
      : null;

    return {
      totalWorkouts,
      thisWeekWorkouts,
      totalVolume: Math.round(totalVolume),
      displayWeight,
      displayGoalWeight,
      totalExercises: data.exercises.length,
      totalRoutines: data.routines.length,
    };
  }, [data, profile]);

  const recentWorkouts = useMemo(() => {
    return [...(data.workouts || [])].slice(0, 4);
  }, [data.workouts]);

  return (
    <div className="space-y-6">
      {/* Quick Launch Workout from Routine */}
      {activeSessionToStart && (
        <NewWorkoutDialog
          open={Boolean(activeSessionToStart)}
          onOpenChange={(open) => {
            if (!open) setActiveSessionToStart(null);
          }}
          initialRoutineId={activeSessionToStart.routineId}
          initialRoutineDayId={activeSessionToStart.routineDayId}
          defaultWorkoutName={`${activeSessionToStart.routineName} - ${activeSessionToStart.dayName}`}
        />
      )}

      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-xl border bg-gradient-to-r from-card via-card to-primary/5 p-6 shadow-sm">
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1 bg-background/80 py-0.5 text-xs text-primary"
              >
                <Sparkles className="size-3" />
                Iron Forge Tracker
              </Badge>
              <span className="text-xs text-muted-foreground">
                {new Intl.DateTimeFormat("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                }).format(new Date())}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
              {greeting}, {profile?.firstName || "Athlete"}.
            </h1>
            <p className="text-xs text-muted-foreground max-w-xl">
              Consistency builds strength. Track your lifts, conquer your goals,
              and push your limits today.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <NewWorkoutDialog
              trigger={
                <Button className="gap-2 shadow-sm font-medium">
                  <Dumbbell className="size-4" />
                  Log Workout
                </Button>
              }
            />
            <NewExerciseDialog
              trigger={
                <Button variant="outline" className="gap-1.5 bg-background">
                  <Plus className="size-3.5" />
                  Add Exercise
                </Button>
              }
            />
          </div>
        </div>
      </div>

      {/* TODAY'S SCHEDULED WORKOUT CARD */}
      {todayScheduleInfo && (
        <Card className="rounded-xl border border-primary/40 bg-gradient-to-r from-card via-card to-primary/10 shadow-xs overflow-hidden">
          <CardHeader className="border-b pb-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground text-[10px] py-0 px-2 uppercase tracking-wider font-bold">
                    Today&apos;s Workout Plan
                  </Badge>
                  <span className="text-xs font-semibold capitalize text-foreground">
                    {todayDayOfWeek}
                  </span>
                </div>
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  {todayScheduleInfo.day ? (
                    <>
                      <Dumbbell className="size-5 text-primary" />
                      {todayScheduleInfo.day.name}
                      {todayScheduleInfo.day.notes && (
                        <span className="text-xs font-normal text-muted-foreground">
                          ({todayScheduleInfo.day.notes})
                        </span>
                      )}
                    </>
                  ) : todayScheduleInfo.isRest ? (
                    <>
                      <span>😴</span> Rest & Active Recovery Day
                    </>
                  ) : (
                    <>
                      <Calendar className="size-5 text-primary" />
                      {todayScheduleInfo.routine.name}
                    </>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Part of split:{" "}
                  <strong>{todayScheduleInfo.routine.name}</strong>
                </CardDescription>
              </div>

              {todayScheduleInfo.day && (
                <Button
                  size="default"
                  onClick={() =>
                    setActiveSessionToStart({
                      routineId: todayScheduleInfo.routine.id,
                      routineDayId: todayScheduleInfo.day!.id,
                      dayName: todayScheduleInfo.day!.name,
                      routineName: todayScheduleInfo.routine.name,
                    })
                  }
                  className="gap-2 shadow-sm font-semibold self-start sm:self-auto"
                >
                  <Dumbbell className="size-4" />
                  Start Today&apos;s Workout
                </Button>
              )}
            </div>
          </CardHeader>

          {/* Today's Exercises Preview */}
          {todayScheduleInfo.day &&
            todayScheduleInfo.day.exercises.length > 0 && (
              <CardContent className="pt-3.5 pb-4 space-y-2">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Planned Exercises ({todayScheduleInfo.day.exercises.length})
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {todayScheduleInfo.day.exercises.map((rEx, i) => {
                    const exDetail = data.exercises.find(
                      (e) => e.id === rEx.exerciseId,
                    );
                    return (
                      <div
                        key={rEx.id || i}
                        className="flex items-center gap-1.5 rounded-lg border bg-background/80 px-2.5 py-1 text-xs shadow-2xs"
                      >
                        <span className="font-medium text-foreground">
                          {exDetail?.name || "Exercise"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          ({rEx.sets.length} sets)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            )}

          {/* Weekly Schedule Mini Preview */}
          {todayScheduleInfo.routine.schedule && (
            <div className="border-t bg-muted/10 px-4 py-2.5">
              <div className="grid grid-cols-7 gap-1 text-center">
                {DAYS_OF_WEEK_ORDER.map((day) => {
                  const isCurrentDay = day.key === todayDayOfWeek;
                  const assignedDayId =
                    todayScheduleInfo.routine.schedule?.[day.key];
                  const assignedDay = todayScheduleInfo.routine.days.find(
                    (d) => d.id === assignedDayId,
                  );

                  return (
                    <div
                      key={day.key}
                      className={`p-1 rounded text-[10px] border transition-all ${
                        isCurrentDay
                          ? "bg-primary text-primary-foreground border-primary font-bold shadow-xs"
                          : assignedDay
                            ? "bg-background/80 border-border font-medium text-foreground"
                            : "bg-muted/20 border-transparent text-muted-foreground"
                      }`}
                    >
                      <div className="text-[9px] uppercase tracking-tight opacity-90">
                        {day.short}
                      </div>
                      <div className="truncate text-[10px] mt-0.5">
                        {assignedDay ? assignedDay.name : "Rest"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Key Metric Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Workouts This Week */}
        <Card className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Workouts
            </span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Flame className="size-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight">
              {stats.thisWeekWorkouts}
            </span>
            <span className="text-xs text-muted-foreground">this week</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
            <CheckCircle2 className="size-3 text-emerald-500 inline" />
            {stats.totalWorkouts} total workouts logged
          </p>
        </Card>

        {/* Metric 2: Body Weight Tracker */}
        <Card className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Current Weight
            </span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Scale className="size-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight">
              {stats.displayWeight ? `${stats.displayWeight}` : "—"}
            </span>
            <span className="text-xs text-muted-foreground">{unit}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              Goal:{" "}
              {stats.displayGoalWeight
                ? `${stats.displayGoalWeight} ${unit}`
                : "Not set"}
            </span>
            {stats.displayWeight && stats.displayGoalWeight && (
              <span className="font-medium text-primary">
                {Math.abs(
                  stats.displayWeight - stats.displayGoalWeight,
                ).toFixed(1)}{" "}
                {unit} to go
              </span>
            )}
          </div>
        </Card>

        {/* Metric 3: Daily Steps Target */}
        <Card className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Daily Steps Goal
            </span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Activity className="size-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight">
              {profile?.dailySteps
                ? profile.dailySteps.toLocaleString()
                : "10,000"}
            </span>
            <span className="text-xs text-muted-foreground">steps</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Target daily step count for active recovery
          </p>
        </Card>

        {/* Metric 4: Library & Routines */}
        <Card className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Exercises & Splits
            </span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Trophy className="size-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight">
              {stats.totalExercises}
            </span>
            <span className="text-xs text-muted-foreground">exercises</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground flex items-center justify-between">
            <span>{stats.totalRoutines} saved routine splits</span>
            <button
              onClick={() => onNavigateTab("routines")}
              className="text-primary hover:underline font-medium inline-flex items-center gap-0.5"
            >
              View <ArrowUpRight className="size-3" />
            </button>
          </p>
        </Card>
      </div>

      {/* GitHub-style Activity Heatmap & Streak */}
      <ActivityHeatmap />

      {/* Main Grid: Recent Activity & Routines */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Cols: Recent Workouts */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-3.5">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <BarChart3 className="size-4 text-primary" />
                  Recent Workouts
                </CardTitle>
                <CardDescription className="text-xs">
                  Your latest recorded training sessions
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onNavigateTab("workouts")}
                  className="text-xs gap-1"
                >
                  View All
                  <ChevronRight className="size-3" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {recentWorkouts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                  <Dumbbell className="size-8 opacity-30 mb-2" />
                  <p className="text-xs font-semibold text-foreground">
                    No workouts logged yet
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xs">
                    Start your first session above to track sets, reps, and
                    weights.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentWorkouts.map((workout) => {
                    const totalSets = workout.exercises.reduce(
                      (acc, ex) => acc + ex.sets.length,
                      0,
                    );
                    const totalReps = workout.exercises.reduce(
                      (acc, ex) =>
                        acc +
                        ex.sets.reduce((sAcc, s) => sAcc + (s.reps || 0), 0),
                      0,
                    );

                    return (
                      <div
                        key={workout.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg border bg-muted/15 hover:bg-muted/30 transition-all text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">
                              {workout.name}
                            </span>
                            <Badge
                              variant="secondary"
                              className="text-[10px] py-0 px-1.5"
                            >
                              {formatDate(workout.date)}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                            <span>{workout.exercises.length} exercises</span>
                            <span>•</span>
                            <span>{totalSets} sets</span>
                            <span>•</span>
                            <span>{totalReps} total reps</span>
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => onNavigateTab("workouts")}
                          className="self-end sm:self-auto text-xs"
                        >
                          Details
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 1 Col: Routine Splits & Goals */}
        <div className="space-y-6">
          {/* Active Routines Split Preview */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-3.5">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <CalendarDays className="size-4 text-primary" />
                  Routines & Splits
                </CardTitle>
                <CardDescription className="text-xs">
                  Saved workout splits
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigateTab("routines")}
                className="text-xs gap-1"
              >
                Manage
                <ChevronRight className="size-3" />
              </Button>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              {data.routines.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  No routines created yet.
                </div>
              ) : (
                data.routines.slice(0, 2).map((routine) => (
                  <div
                    key={routine.id}
                    className="p-3 rounded-lg border bg-muted/15 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">
                        {routine.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {routine.days.length} days
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {routine.days.map((day) => (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() =>
                            setActiveSessionToStart({
                              routineId: routine.id,
                              routineDayId: day.id,
                              dayName: day.name,
                              routineName: routine.name,
                            })
                          }
                          className="text-[10px] bg-background border hover:border-primary px-1.5 py-0.5 rounded text-muted-foreground hover:text-foreground transition-all"
                        >
                          {day.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Current Goals Card */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-3.5">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Target className="size-4 text-primary" />
                  Fitness Goals
                </CardTitle>
                <CardDescription className="text-xs">
                  Active priorities
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigateTab("settings")}
                className="text-xs gap-1"
              >
                Edit
                <ChevronRight className="size-3" />
              </Button>
            </CardHeader>

            <CardContent className="pt-4 space-y-2">
              {profile?.goals && profile.goals.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {profile.goals.map((g: Goal) => {
                    const label =
                      GOAL_OPTIONS.find((opt) => opt.id === g)?.label || g;
                    return (
                      <Badge
                        key={g}
                        variant="secondary"
                        className="text-[11px] py-0.5 px-2"
                      >
                        {label}
                      </Badge>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No specific goals selected yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
