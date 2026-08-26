"use client";

import { useMemo } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Calendar,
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
import type { Goal } from "@/lib/types";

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

interface DashboardOverviewProps {
  onNavigateTab: (tab: string) => void;
}

export function DashboardOverview({ onNavigateTab }: DashboardOverviewProps) {
  const { data } = useIronForge();
  const profile = data.profile;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  // Time-based greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  // Total volume and stats
  const stats = useMemo(() => {
    const workouts = data.workouts || [];
    const totalWorkouts = workouts.length;

    // Filter for this week's workouts
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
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
                  Start Workout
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
              onClick={() => onNavigateTab("exercises")}
              className="text-primary hover:underline font-medium inline-flex items-center gap-0.5"
            >
              View <ArrowUpRight className="size-3" />
            </button>
          </p>
        </Card>
      </div>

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
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
                  <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                    <Dumbbell className="size-6" />
                  </div>
                  <h3 className="text-sm font-semibold">
                    No workouts logged yet
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                    Ready to hit the iron? Log your first workout session to
                    track your volume, sets, and progress over time.
                  </p>
                  <NewWorkoutDialog
                    trigger={
                      <Button size="sm" className="gap-1.5">
                        <Plus className="size-3.5" />
                        Log Your First Workout
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {recentWorkouts.map((workout) => {
                    const totalSets = workout.exercises.reduce(
                      (acc, ex) => acc + ex.sets.length,
                      0,
                    );
                    const totalExerciseCount = workout.exercises.length;

                    return (
                      <div
                        key={workout.id}
                        className="flex flex-col gap-2 rounded-lg border p-3.5 transition-all hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-foreground">
                              {workout.name}
                            </span>
                            <Badge
                              variant="secondary"
                              className="text-[10px] py-0 px-1.5"
                            >
                              {totalExerciseCount}{" "}
                              {totalExerciseCount === 1
                                ? "exercise"
                                : "exercises"}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            <span>📅 {formatDate(workout.date)}</span>
                            <span>⚡ {totalSets} sets performed</span>
                            {workout.notes && (
                              <span className="italic truncate max-w-[200px]">
                                &ldquo;{workout.notes}&rdquo;
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => onNavigateTab("workouts")}
                            className="text-xs"
                          >
                            Details
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Categories Explorer */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3.5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Target className="size-4 text-primary" />
                Target Muscle Groups
              </CardTitle>
              <CardDescription className="text-xs">
                Filter and browse exercises by category
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex flex-wrap gap-2">
                {data.categories.slice(0, 10).map((cat) => {
                  const count = data.exercises.filter(
                    (e) => e.categoryId === cat.id,
                  ).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => onNavigateTab("exercises")}
                      className="group inline-flex items-center gap-1.5 rounded-lg border bg-muted/20 px-2.5 py-1 text-xs transition-all hover:bg-primary/10 hover:border-primary/30"
                    >
                      <span className="font-medium">{cat.name}</span>
                      <span className="rounded-full bg-background px-1.5 py-0.2 text-[10px] text-muted-foreground group-hover:text-primary">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Active Routines & Goals */}
        <div className="space-y-4">
          {/* Active Goals */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3.5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Target className="size-4 text-primary" />
                Your Focus Goals
              </CardTitle>
              <CardDescription className="text-xs">
                Key targets selected during setup
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5">
              {profile?.goals && profile.goals.length > 0 ? (
                profile.goals.map((g: Goal) => {
                  const goalInfo = GOAL_OPTIONS.find((opt) => opt.id === g);
                  return (
                    <div
                      key={g}
                      className="flex items-start gap-2.5 rounded-lg border bg-muted/10 p-2.5 text-xs"
                    >
                      <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary mt-0.5">
                        <CheckCircle2 className="size-3" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">
                          {goalInfo?.label || g}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {goalInfo?.description}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground">
                  No goals selected.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Routine Splits Preview */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3.5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="size-4 text-primary" />
                  Routine Splits
                </CardTitle>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onNavigateTab("routines")}
                  className="text-xs"
                >
                  Manage
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {data.routines.length === 0 ? (
                <div className="rounded-lg border border-dashed p-4 text-center">
                  <p className="text-xs font-medium">No routine splits saved</p>
                  <p className="text-[11px] text-muted-foreground mt-1 mb-3">
                    Organize your workouts into splits (e.g. Push/Pull/Legs).
                  </p>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => onNavigateTab("routines")}
                    className="text-xs gap-1"
                  >
                    <Plus className="size-3" />
                    Create Split
                  </Button>
                </div>
              ) : (
                data.routines.slice(0, 3).map((routine) => (
                  <div
                    key={routine.id}
                    className="flex items-center justify-between rounded-lg border p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {routine.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {routine.days.length} split days
                      </p>
                    </div>
                    <NewWorkoutDialog
                      defaultWorkoutName={routine.name}
                      initialRoutineId={routine.id}
                      trigger={
                        <Button size="xs" variant="secondary" className="gap-1">
                          Start
                        </Button>
                      }
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
