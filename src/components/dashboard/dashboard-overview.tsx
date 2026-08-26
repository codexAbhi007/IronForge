"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  LogOut,
  Plus,
  QrCode,
  Scale,
  Timer,
  Trophy,
  UtensilsCrossed,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId, formatDate, kgToLb, todayKey } from "@/lib/utils";
import type { DayOfWeek, Workout } from "@/lib/types";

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
import { QrScannerModal } from "./qr-scanner-modal";
import { StepLogDialog } from "./step-log-dialog";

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

// External Clock Store (Cached, zero infinite loop during render)
let currentClock = {
  time: "",
  date: "",
  minuteBucket: 0,
};

if (typeof window !== "undefined") {
  const initDate = new Date();
  currentClock = {
    time: initDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }),
    date: new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    }).format(initDate),
    minuteBucket: Math.floor(initDate.getTime() / 60000),
  };
}

const clockListeners = new Set<() => void>();
let clockTimerId: ReturnType<typeof setInterval> | null = null;

function tickClock() {
  const now = new Date();
  currentClock = {
    time: now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }),
    date: new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    }).format(now),
    minuteBucket: Math.floor(now.getTime() / 60000),
  };
  clockListeners.forEach((fn) => fn());
}

function subscribeToClock(callback: () => void) {
  clockListeners.add(callback);
  if (!clockTimerId) {
    clockTimerId = setInterval(tickClock, 1000);
  }
  return () => {
    clockListeners.delete(callback);
    if (clockListeners.size === 0 && clockTimerId) {
      clearInterval(clockTimerId);
      clockTimerId = null;
    }
  };
}

function getClockSnapshot() {
  return currentClock.time;
}

function getServerClockSnapshot() {
  return "";
}

function getDateSnapshot() {
  return currentClock.date;
}

function getMinuteSnapshot() {
  return currentClock.minuteBucket;
}

function getServerMinuteSnapshot() {
  return 0;
}

export function DashboardOverview({ onNavigateTab }: DashboardOverviewProps) {
  const { data, replaceData } = useIronForge();
  const profile = data.profile;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  const [activeSessionToStart, setActiveSessionToStart] = useState<{
    routineId: string;
    routineDayId: string;
    dayName: string;
    routineName: string;
  } | null>(null);

  // QR Gate scanning state
  const [scanModalTarget, setScanModalTarget] = useState<
    "check_in" | "check_out" | null
  >(null);
  const [sessionToast, setSessionToast] = useState<string | null>(null);
  const [isStepDialogOpen, setIsStepDialogOpen] = useState(false);

  const activeGymSession = profile?.activeGymSession || null;

  // Live timer using useSyncExternalStore (hydration-safe, zero cascading renders)
  const liveTimeString = useSyncExternalStore(
    subscribeToClock,
    getClockSnapshot,
    getServerClockSnapshot,
  );

  const liveDateString = useSyncExternalStore(
    subscribeToClock,
    getDateSnapshot,
    () => "",
  );

  const currentMinuteBucket = useSyncExternalStore(
    subscribeToClock,
    getMinuteSnapshot,
    getServerMinuteSnapshot,
  );

  // Time-based greeting (5 PM is Good evening)
  const greeting = useMemo(() => {
    // Rely on currentMinuteBucket for reactive wakeups on minute shifts
    if (currentMinuteBucket < 0) return "Welcome back";
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    if (hour >= 17 && hour < 22) return "Good evening";
    return "Good night";
  }, [currentMinuteBucket]);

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

  // Filter for Weekday Training Time Chart
  const [sessionTimeFilter, setSessionTimeFilter] = useState<
    "week" | "month" | "all"
  >("all");

  const weekdaySessionData = useMemo(() => {
    const weekStartsOnSunday = profile?.weekStartsOn === "sunday";
    const baseDays = weekStartsOnSunday
      ? [
          { dayIndex: 0, key: "sunday", name: "Sun", fullName: "Sunday" },
          { dayIndex: 1, key: "monday", name: "Mon", fullName: "Monday" },
          { dayIndex: 2, key: "tuesday", name: "Tue", fullName: "Tuesday" },
          { dayIndex: 3, key: "wednesday", name: "Wed", fullName: "Wednesday" },
          { dayIndex: 4, key: "thursday", name: "Thu", fullName: "Thursday" },
          { dayIndex: 5, key: "friday", name: "Fri", fullName: "Friday" },
          { dayIndex: 6, key: "saturday", name: "Sat", fullName: "Saturday" },
        ]
      : [
          { dayIndex: 1, key: "monday", name: "Mon", fullName: "Monday" },
          { dayIndex: 2, key: "tuesday", name: "Tue", fullName: "Tuesday" },
          { dayIndex: 3, key: "wednesday", name: "Wed", fullName: "Wednesday" },
          { dayIndex: 4, key: "thursday", name: "Thu", fullName: "Thursday" },
          { dayIndex: 5, key: "friday", name: "Fri", fullName: "Friday" },
          { dayIndex: 6, key: "saturday", name: "Sat", fullName: "Saturday" },
          { dayIndex: 0, key: "sunday", name: "Sun", fullName: "Sunday" },
        ];

    const now = new Date();
    const filteredWorkouts = data.workouts.filter((w) => {
      if (sessionTimeFilter === "all") return true;
      const wDate = new Date(w.date);
      if (sessionTimeFilter === "week") {
        const startOfWeek = new Date(now);
        const day = startOfWeek.getDay();
        const diff = weekStartsOnSunday
          ? startOfWeek.getDate() - day
          : startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);
        startOfWeek.setHours(0, 0, 0, 0);
        return wDate >= startOfWeek;
      }
      if (sessionTimeFilter === "month") {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return wDate >= startOfMonth;
      }
      return true;
    });

    const dayMinutesMap = new Map<
      number,
      { minutes: number; sessions: number }
    >();
    baseDays.forEach((d) =>
      dayMinutesMap.set(d.dayIndex, { minutes: 0, sessions: 0 }),
    );

    filteredWorkouts.forEach((w) => {
      const d = new Date(w.date).getDay();
      const mins = w.durationMinutes || 45;
      const prev = dayMinutesMap.get(d) || { minutes: 0, sessions: 0 };
      dayMinutesMap.set(d, {
        minutes: prev.minutes + mins,
        sessions: prev.sessions + 1,
      });
    });

    return baseDays.map((d) => {
      const stat = dayMinutesMap.get(d.dayIndex) || { minutes: 0, sessions: 0 };
      const hours = Math.round((stat.minutes / 60) * 10) / 10;
      return {
        day: d.name,
        fullName: d.fullName,
        hours,
        minutes: stat.minutes,
        sessions: stat.sessions,
      };
    });
  }, [data.workouts, profile?.weekStartsOn, sessionTimeFilter]);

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

  // Overall workout metrics with synchronized weight
  const stats = useMemo(() => {
    const totalWorkouts = data.workouts.length;

    // This week's workouts
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const thisWeekWorkouts = data.workouts.filter((w) => {
      const wDate = new Date(w.date);
      return wDate >= startOfWeek && wDate <= now;
    }).length;

    // Synchronized latest weight from bodyMetrics or profile
    const latestMetric =
      data.bodyMetrics && data.bodyMetrics.length > 0
        ? data.bodyMetrics[0]
        : null;
    const currentWeight = latestMetric?.weight ?? profile?.weight;
    const goalWeight = profile?.goalWeight;

    const displayWeight = currentWeight
      ? profile?.unitSystem === "imperial"
        ? Math.round(kgToLb(currentWeight))
        : Math.round(currentWeight * 10) / 10
      : null;

    const displayGoalWeight = goalWeight
      ? profile?.unitSystem === "imperial"
        ? Math.round(kgToLb(goalWeight))
        : Math.round(goalWeight * 10) / 10
      : null;

    return {
      totalWorkouts,
      thisWeekWorkouts,
      displayWeight,
      displayGoalWeight,
      totalExercises: data.exercises.length,
      totalRoutines: data.routines.length,
    };
  }, [
    data.workouts,
    data.exercises.length,
    data.routines.length,
    data.bodyMetrics,
    profile,
  ]);

  const todayKeyStr = todayKey();
  const todayFoodLog = data.foodLogs?.find((d) => d.date === todayKeyStr);
  const todayNutrition = useMemo(() => {
    let cal = 0;
    let p = 0;
    let c = 0;
    let f = 0;
    todayFoodLog?.meals?.forEach((m) => {
      m.items?.forEach((item) => {
        cal += item.calories || 0;
        p += item.protein || 0;
        c += item.carbs || 0;
        f += item.fat || 0;
      });
    });
    return {
      calories: Math.round(cal),
      protein: Math.round(p * 10) / 10,
      carbs: Math.round(c * 10) / 10,
      fat: Math.round(f * 10) / 10,
    };
  }, [todayFoodLog]);

  const todayStepLog = data.stepLogs?.find((s) => s.date === todayKeyStr);
  const todaySteps = todayStepLog?.steps || 0;
  const targetSteps = profile?.dailySteps || 10000;
  const stepProgress = Math.min(
    100,
    Math.round((todaySteps / targetSteps) * 100),
  );

  const recentWorkouts = useMemo(() => {
    return [...(data.workouts || [])].slice(0, 4);
  }, [data.workouts]);

  // Handle Gym Check-In
  const handleCheckIn = (_decodedText: string, timestamp: string) => {
    const checkInTime = timestamp || new Date().toISOString();
    const plannedWorkoutName = todayScheduleInfo?.day
      ? `${todayScheduleInfo.routine.name} - ${todayScheduleInfo.day.name}`
      : "Gym Workout Session";

    if (!profile) return;

    replaceData({
      ...data,
      profile: {
        ...profile,
        activeGymSession: {
          checkInTime,
          routineId: todayScheduleInfo?.routine?.id || null,
          routineDayId: todayScheduleInfo?.day?.id || null,
          workoutName: plannedWorkoutName,
        },
      },
    });

    const formattedTime = new Date(checkInTime).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    setSessionToast(
      `🟢 Checked in at ${formattedTime}! Gym session is active.`,
    );
    setTimeout(() => setSessionToast(null), 6000);
  };

  // Handle Gym Check-Out & Auto-log Workout
  const handleCheckOut = (_decodedText: string, timestamp: string) => {
    if (!profile || !profile.activeGymSession) return;

    const checkInTime = profile.activeGymSession.checkInTime;
    const checkOutTime = timestamp || new Date().toISOString();

    const startMs = new Date(checkInTime).getTime();
    const endMs = new Date(checkOutTime).getTime();
    const durationMinutes = Math.max(1, Math.round((endMs - startMs) / 60000));

    const workoutName =
      profile.activeGymSession.workoutName || "Gym Workout Session";

    const startObj = new Date(checkInTime);
    const endObj = new Date(checkOutTime);
    const startStr = `${String(startObj.getHours()).padStart(2, "0")}:${String(startObj.getMinutes()).padStart(2, "0")}`;
    const endStr = `${String(endObj.getHours()).padStart(2, "0")}:${String(endObj.getMinutes()).padStart(2, "0")}`;

    const completedWorkout: Workout = {
      id: createId("workout"),
      date: todayKey(),
      name: workoutName,
      place: profile.gymName?.trim() || "Gym",
      notes: "Auto-logged via Gym QR Check-in & Check-out",
      routineId: profile.activeGymSession.routineId || null,
      routineDayId: profile.activeGymSession.routineDayId || null,
      startTime: startStr,
      endTime: endStr,
      startedAt: checkInTime,
      completedAt: checkOutTime,
      checkInTime,
      checkOutTime,
      durationMinutes,
      isAttendanceOnly: true,
      exercises: [],
    };

    replaceData({
      ...data,
      profile: {
        ...profile,
        activeGymSession: null,
      },
      workouts: [completedWorkout, ...data.workouts],
    });

    setSessionToast(
      `✓ Checked out! Recorded ${durationMinutes} min workout session in your history.`,
    );
    setTimeout(() => setSessionToast(null), 6000);
  };

  // Calculate live elapsed minutes for active session
  const elapsedMinutes =
    activeGymSession && currentMinuteBucket > 0
      ? Math.max(
          1,
          Math.round(
            currentMinuteBucket -
              Math.floor(
                new Date(activeGymSession.checkInTime).getTime() / 60000,
              ),
          ),
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Active routine quick start dialog trigger if selected */}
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

      {/* Session Toast Notification */}
      {sessionToast && (
        <div className="p-3.5 rounded-xl border bg-primary/10 border-primary/30 text-foreground text-xs font-semibold flex items-center justify-between gap-2 shadow-xs animate-in fade-in-0">
          <span>{sessionToast}</span>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setSessionToast(null)}
            className="text-xs h-6 px-2"
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* ACTIVE GYM SESSION TRACKER BANNER */}
      {activeGymSession && (
        <Card className="rounded-xl border-2 border-emerald-500/60 bg-gradient-to-r from-emerald-500/10 via-card to-card p-4 sm:p-5 shadow-xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="relative flex size-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex size-3 rounded-full bg-emerald-500"></span>
                </span>
                <Badge className="bg-emerald-500/20 text-emerald-500 border-emerald-500/30 text-xs font-bold py-0.5">
                  Gym Session in Progress
                </Badge>
                <span className="text-xs font-mono font-bold text-foreground">
                  ⏱️ {elapsedMinutes}m elapsed
                </span>
              </div>

              <h3 className="text-base font-bold text-foreground">
                {activeGymSession.workoutName || "Active Gym Workout"}
              </h3>

              <p className="text-xs text-muted-foreground">
                Checked in at{" "}
                {new Date(activeGymSession.checkInTime).toLocaleTimeString(
                  "en-US",
                  { hour: "2-digit", minute: "2-digit", hour12: true },
                )}
                . Scan exit QR when leaving to automatically save duration.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <NewWorkoutDialog
                initialRoutineId={activeGymSession.routineId || undefined}
                initialRoutineDayId={activeGymSession.routineDayId || undefined}
                defaultWorkoutName={activeGymSession.workoutName || undefined}
                trigger={
                  <Button size="sm" className="gap-1.5 font-medium shadow-xs">
                    <Dumbbell className="size-3.5" />
                    Log Exercises & Sets
                  </Button>
                }
              />

              <Button
                variant="outline"
                size="sm"
                onClick={() => setScanModalTarget("check_out")}
                className="gap-1.5 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10 font-medium"
              >
                <LogOut className="size-3.5" />
                Scan Exit QR & Finish
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-xl border bg-gradient-to-r from-card via-card to-primary/5 p-6 shadow-sm">
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className="gap-1 bg-background/80 py-0.5 text-xs text-primary font-semibold"
              >
                <Flame className="size-3" />
                Iron Forge Tracker
              </Badge>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="size-3 text-muted-foreground" />
                <span>{liveDateString || "Today"}</span>
                <span className="text-muted-foreground/40">·</span>
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/70 shadow-2xs">
                  <Clock className="size-3 text-primary animate-pulse" />
                  <span>{liveTimeString || "--:--:--"}</span>
                </div>
              </div>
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
            {activeGymSession ? (
              <Button
                variant="default"
                onClick={() => setScanModalTarget("check_out")}
                className="gap-2 shadow-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <LogOut className="size-4" />
                Gym Check-Out
              </Button>
            ) : (
              <Button
                variant="default"
                onClick={() => setScanModalTarget("check_in")}
                className="gap-2 shadow-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <QrCode className="size-4" />
                Gym Check-In
              </Button>
            )}

            <NewWorkoutDialog
              trigger={
                <Button
                  variant={activeGymSession ? "default" : "outline"}
                  className="gap-2 shadow-xs font-medium"
                >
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
        <Card
          onClick={() => onNavigateTab("analysis")}
          className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Current Weight & Body Stats →
            </span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all">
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

        {/* Metric 3: Daily Steps Target & Quick Logger */}
        <Card
          onClick={() => setIsStepDialogOpen(true)}
          className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Daily Steps
            </span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <Footprints className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl font-bold tracking-tight font-mono text-foreground">
              {todaySteps > 0 ? todaySteps.toLocaleString() : "0"}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              / {targetSteps.toLocaleString()} steps
            </span>
          </div>
          <div className="mt-2 space-y-1">
            <div className="h-1.5 w-full rounded-full bg-muted/40 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${stepProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
              <span>{stepProgress}% of goal</span>
              <span className="text-primary font-semibold group-hover:underline">
                + Log Steps
              </span>
            </div>
          </div>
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
            <span className="text-xs text-muted-foreground">movements</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {stats.totalRoutines} saved routine splits
          </p>
        </Card>
      </div>

      {/* TODAY'S SCHEDULED WORKOUT CARD */}
      {todayScheduleInfo && (
        <Card className="rounded-xl border border-primary/40 bg-gradient-to-r from-card via-card to-primary/10 shadow-xs overflow-hidden">
          <CardHeader className="border-b pb-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="bg-primary text-primary-foreground text-[10px] py-0 px-2 uppercase tracking-wider font-bold">
                    Today&apos;s Workout Plan
                  </Badge>
                  <span className="text-xs font-semibold capitalize text-foreground">
                    {todayDayOfWeek}
                  </span>
                  {activeGymSession && (
                    <Badge className="bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 text-[10px] py-0 px-2 font-mono font-bold">
                      🟢 Checked In:{" "}
                      {new Date(
                        activeGymSession.checkInTime,
                      ).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })}{" "}
                      ({elapsedMinutes}m)
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  {todayScheduleInfo.day ? (
                    <>
                      <Dumbbell className="size-5 text-primary" />
                      {todayScheduleInfo.day.name}
                      {todayScheduleInfo.day.notes && (
                        <span className="text-xs font-normal text-muted-foreground">
                          · {todayScheduleInfo.day.notes}
                        </span>
                      )}
                    </>
                  ) : todayScheduleInfo.isRest ? (
                    <>😴 Rest & Recovery Day</>
                  ) : (
                    <>No Workout Assigned</>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Active Routine:{" "}
                  <span className="font-semibold text-foreground">
                    {todayScheduleInfo.routine.name}
                  </span>
                </CardDescription>
              </div>

              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                {todayScheduleInfo.day && (
                  <Button
                    size="sm"
                    onClick={() =>
                      setActiveSessionToStart({
                        routineId: todayScheduleInfo.routine.id,
                        routineDayId: todayScheduleInfo.day!.id,
                        dayName: todayScheduleInfo.day!.name,
                        routineName: todayScheduleInfo.routine.name,
                      })
                    }
                    className="gap-2 shadow-sm font-semibold"
                  >
                    <Dumbbell className="size-4" />
                    Start Workout
                  </Button>
                )}

                {activeGymSession ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setScanModalTarget("check_out")}
                    className="gap-1.5 border-primary/40 text-primary hover:bg-primary/10 font-semibold"
                  >
                    <LogOut className="size-3.5" />
                    Check-Out
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setScanModalTarget("check_in")}
                    className="gap-1.5 border-primary/40 text-primary hover:bg-primary/10 font-semibold"
                  >
                    <QrCode className="size-3.5" />
                    Check-In
                  </Button>
                )}
              </div>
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

      {/* TODAY'S NUTRITION & MACROS SNAPSHOT */}
      <Card className="rounded-xl border bg-card p-4 transition-all hover:border-primary/40 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="size-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-foreground">
                  Today&apos;s Nutrition & Macros
                </span>
                <Badge
                  variant="secondary"
                  className="text-[10px] py-0 font-mono"
                >
                  {todayNutrition.calories} /{" "}
                  {profile?.nutritionGoals?.targetCalories || 2200} kcal
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                <span className="text-blue-500 font-semibold">
                  P: {todayNutrition.protein}g /{" "}
                  {profile?.nutritionGoals?.targetProtein || 150}g
                </span>{" "}
                ·{" "}
                <span className="text-amber-500 font-semibold">
                  C: {todayNutrition.carbs}g /{" "}
                  {profile?.nutritionGoals?.targetCarbs || 220}g
                </span>{" "}
                ·{" "}
                <span className="text-rose-500 font-semibold">
                  F: {todayNutrition.fat}g /{" "}
                  {profile?.nutritionGoals?.targetFat || 65}g
                </span>
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onNavigateTab("food-log")}
            className="gap-1 text-xs shrink-0"
          >
            Open Food Log
            <ChevronRight className="size-3" />
          </Button>
        </div>
      </Card>

      {/* TOTAL DAY SESSION TRAINING TIME GRAPH */}
      <Card className="rounded-xl border bg-card shadow-xs overflow-hidden">
        <CardHeader className="border-b pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Timer className="size-4 text-primary" />
              Total Day Session Training Time
            </CardTitle>
            <CardDescription className="text-xs">
              Cumulative workout hours aggregated across each day of the week (
              {profile?.weekStartsOn === "sunday" ? "Sun - Sat" : "Mon - Sun"}).
            </CardDescription>
          </div>

          <div className="flex items-center rounded-lg border bg-muted/20 p-0.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSessionTimeFilter("week")}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
                sessionTimeFilter === "week"
                  ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setSessionTimeFilter("month")}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
                sessionTimeFilter === "month"
                  ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => setSessionTimeFilter("all")}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
                sessionTimeFilter === "all"
                  ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Time
            </button>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weekdaySessionData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit="h" />
                <RechartsTooltip
                  formatter={(value) => [`${value} hrs`, "Training Time"]}
                  labelFormatter={(label) => {
                    const item = weekdaySessionData.find(
                      (d) => d.day === label,
                    );
                    return item
                      ? `${item.fullName} (${item.sessions} ${item.sessions === 1 ? "session" : "sessions"})`
                      : String(label);
                  }}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="hours"
                  name="Training Hours"
                  fill="#f97316"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* COMMIT GRAPH ACTIVITY HEATMAP */}
      <ActivityHeatmap />

      {/* Recent Workouts List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-tight text-foreground flex items-center gap-2">
            <Dumbbell className="size-4 text-primary" />
            Recent Workouts
          </h3>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onNavigateTab("workouts")}
            className="text-xs text-primary hover:text-primary gap-1"
          >
            View All Workouts
            <ChevronRight className="size-3.5" />
          </Button>
        </div>

        {recentWorkouts.length === 0 ? (
          <Card className="rounded-xl border bg-card p-6 text-center shadow-xs">
            <p className="text-xs text-muted-foreground">
              No workouts logged yet. Start logging or check in to track your
              gym sessions!
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentWorkouts.map((w) => {
              const totalSets = w.exercises.reduce(
                (acc, ex) => acc + ex.sets.length,
                0,
              );
              return (
                <Card
                  key={w.id}
                  className="rounded-xl border bg-card p-3.5 shadow-2xs hover:border-primary/40 transition-all cursor-pointer"
                  onClick={() => onNavigateTab("workouts")}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold truncate text-foreground">
                      {w.name}
                    </span>
                    <Badge variant="outline" className="text-[9px]">
                      {formatDate(w.date)}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                    {w.durationMinutes ? (
                      <span>⏱️ {w.durationMinutes} mins</span>
                    ) : (
                      <span>{w.exercises.length} exercises</span>
                    )}
                    {totalSets > 0 && <span>· {totalSets} sets</span>}
                  </div>
                  {w.isAttendanceOnly && (
                    <Badge className="mt-2 bg-emerald-500/15 text-emerald-500 text-[9px] py-0">
                      ✓ QR Gate Attendance
                    </Badge>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* QR Scanner Modal for Check-In / Check-Out */}
      <QrScannerModal
        open={Boolean(scanModalTarget)}
        onOpenChange={(open) => {
          if (!open) setScanModalTarget(null);
        }}
        title={
          scanModalTarget === "check_in"
            ? "Gym Check-In"
            : "Gym Check-Out & Finish Workout"
        }
        description={
          scanModalTarget === "check_in"
            ? "Point camera at gym Entry QR, upload a photo of it, or enter code."
            : "Point camera at gym Exit QR, upload a photo of it, or enter code."
        }
        expectedPayload={
          scanModalTarget === "check_in"
            ? profile?.entryQrPayload || null
            : profile?.exitQrPayload || null
        }
        onScanSuccess={(decodedText, timestamp) => {
          if (scanModalTarget === "check_in") {
            handleCheckIn(decodedText, timestamp);
          } else if (scanModalTarget === "check_out") {
            handleCheckOut(decodedText, timestamp);
          }
          setScanModalTarget(null);
        }}
      />

      {/* Daily Steps Quick Logger Dialog */}
      <StepLogDialog
        open={isStepDialogOpen}
        onOpenChange={setIsStepDialogOpen}
      />
    </div>
  );
}
