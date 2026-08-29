"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cog,
  Compass,
  Dumbbell,
  Flame,
  Footprints,
  LogOut,
  Plus,
  QrCode,
  Scale,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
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
import type {
  DayOfWeek,
  SetType,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "@/lib/types";
import { getExerciseTrackingFlags } from "@/lib/exercise-tracking";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { NewWorkoutDialog } from "./new-workout-dialog";
import { NewExerciseDialog } from "./new-exercise-dialog";
import { ActivityHeatmap } from "./activity-heatmap";
import { QrScannerModal } from "./qr-scanner-modal";
import { StepLogDialog } from "./step-log-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DashboardOverviewProps {
  onNavigateTab?: (tab: string) => void;
}

// const DAYS_OF_WEEK_ORDER: { key: DayOfWeek; label: string; short: string }[] = [
//   { key: "monday", label: "Monday", short: "Mon" },
//   { key: "tuesday", label: "Tuesday", short: "Tue" },
//   { key: "wednesday", label: "Wednesday", short: "Wed" },
//   { key: "thursday", label: "Thursday", short: "Thu" },
//   { key: "friday", label: "Friday", short: "Fri" },
//   { key: "saturday", label: "Saturday", short: "Sat" },
//   { key: "sunday", label: "Sunday", short: "Sun" },
// ];

// External Clock Store (Cached, zero infinite loop during render)
const pad2 = (n: number) => String(n).padStart(2, "0");
const formatTimeHHMM = (d: Date) =>
  `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

let currentClock = {
  time: "",
  date: "",
  minuteBucket: 0,
};

if (typeof window !== "undefined") {
  const initDate = new Date();
  currentClock = {
    time: formatTimeHHMM(initDate),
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
  const newBucket = Math.floor(now.getTime() / 60000);
  if (newBucket !== currentClock.minuteBucket || !currentClock.time) {
    currentClock = {
      time: formatTimeHHMM(now),
      date: new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }).format(now),
      minuteBucket: newBucket,
    };
    clockListeners.forEach((fn) => fn());
  }
}

function subscribeToClock(callback: () => void) {
  clockListeners.add(callback);
  if (!clockTimerId) {
    clockTimerId = setInterval(tickClock, 3000);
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
  const router = useRouter();
  const onNavigate =
    onNavigateTab ||
    ((tab: string) => {
      if (tab === "overview") router.push("/");
      else router.push("/" + tab);
    });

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
  const [isMissingQrAlertOpen, setIsMissingQrAlertOpen] = useState(false);
  const [sessionToast, setSessionToast] = useState<string | null>(null);
  const [isStepDialogOpen, setIsStepDialogOpen] = useState(false);

  const activeGymSession = profile?.activeGymSession || null;

  const handleCheckInClick = () => {
    if (!profile?.entryQrPayload || !profile.entryQrPayload.trim()) {
      setIsMissingQrAlertOpen(true);
      return;
    }
    setScanModalTarget("check_in");
  };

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
    const isWorkoutCompleted = (w: Workout) => {
      if (w.checkInTime && !w.checkOutTime && !w.completedAt) return false;
      if (activeGymSession?.workoutId === w.id) return false;
      return true;
    };

    const completedWorkouts = data.workouts.filter(isWorkoutCompleted);

    const filteredWorkouts = completedWorkouts.filter((w) => {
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
  }, [
    data.workouts,
    activeGymSession,
    profile?.weekStartsOn,
    sessionTimeFilter,
  ]);

  const todayKeyStr = todayKey();

  // Active program / routine and today's scheduled day
  const todayScheduleInfo = useMemo(() => {
    const activeProgram = data.programs?.find((p) => p.isActive) || null;
    let activeRoutine: (typeof data.routines)[0] | null = null;
    let programWeekInfo: {
      program: typeof activeProgram;
      weekNumber: number;
      weekName: string;
      focus: string;
    } | null = null;

    if (activeProgram) {
      let currentWeekNum = activeProgram.currentWeekNumber || 1;
      if (activeProgram.startDate) {
        const start = new Date(activeProgram.startDate);
        const now = new Date();
        const diffMs = now.getTime() - start.getTime();
        const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;
        if (diffWeeks >= 1 && diffWeeks <= activeProgram.durationWeeks) {
          currentWeekNum = diffWeeks;
        }
      }
      const currentWeek =
        activeProgram.weeks.find((w) => w.weekNumber === currentWeekNum) ||
        activeProgram.weeks[0];

      if (currentWeek && currentWeek.routineId) {
        activeRoutine =
          data.routines.find((r) => r.id === currentWeek.routineId) || null;
      }

      programWeekInfo = {
        program: activeProgram,
        weekNumber: currentWeekNum,
        weekName: currentWeek?.name || `Week ${currentWeekNum}`,
        focus: currentWeek?.focus || activeProgram.focus || "",
      };
    }

    if (!activeRoutine) {
      activeRoutine =
        data.routines.find((r) => r.isActive) || data.routines[0] || null;
      activeRoutine = data.routines.find((r) => r.isActive) || null;
    }

    if (!activeRoutine) return null;

    const assignedDayId = activeRoutine.schedule?.[todayDayOfWeek];
    const assignedDay = assignedDayId
      ? activeRoutine.days.find((d) => d.id === assignedDayId) || null
      : null;

    const isRest = activeRoutine.schedule && !assignedDayId;

    // Check if today's scheduled workout has already been completed today
    const completedTodayWorkout = assignedDay
      ? data.workouts.find((w) => {
          if (activeGymSession?.workoutId === w.id) return false;
          if (w.checkInTime && !w.checkOutTime && !w.completedAt) return false;

          const isToday = w.date === todayKeyStr;
          if (!isToday) return false;

          const matchesRoutineDay =
            (w.routineDayId && w.routineDayId === assignedDay.id) ||
            (w.routineId === activeRoutine?.id &&
              w.name.toLowerCase().includes(assignedDay.name.toLowerCase())) ||
            w.name.toLowerCase().includes(assignedDay.name.toLowerCase());

          return Boolean(matchesRoutineDay);
        }) || null
      : null;

    return {
      routine: activeRoutine,
      day: assignedDay,
      isRest,
      completedTodayWorkout,
      programWeekInfo,
    };
  }, [
    data.programs,
    data.routines,
    todayDayOfWeek,
    data.workouts,
    todayKeyStr,
    activeGymSession,
  ]);

  // Overall workout metrics with synchronized weight
  const stats = useMemo(() => {
    const isWorkoutCompleted = (w: Workout) => {
      if (w.checkInTime && !w.checkOutTime && !w.completedAt) return false;
      if (activeGymSession?.workoutId === w.id) return false;
      return true;
    };
    const completedWorkouts = data.workouts.filter(isWorkoutCompleted);
    const totalWorkouts = completedWorkouts.length;

    // This week's workouts
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const thisWeekWorkouts = completedWorkouts.filter((w) => {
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

    // Previous weight metric to compare trend (rising / falling)
    const previousMetric =
      data.bodyMetrics && data.bodyMetrics.length > 1
        ? data.bodyMetrics[1]
        : null;

    let weightTrend: "up" | "down" | "same" | null = null;
    let weightTrendDelta: number | null = null;

    if (
      currentWeight !== undefined &&
      currentWeight !== null &&
      previousMetric?.weight !== undefined &&
      previousMetric?.weight !== null
    ) {
      const diff = currentWeight - previousMetric.weight;
      if (Math.abs(diff) >= 0.05) {
        weightTrend = diff > 0 ? "up" : "down";
        const displayDelta =
          profile?.unitSystem === "imperial"
            ? Math.round(kgToLb(Math.abs(diff)) * 10) / 10
            : Math.round(Math.abs(diff) * 10) / 10;
        weightTrendDelta = displayDelta;
      } else {
        weightTrend = "same";
      }
    }

    let goalDiffText: string | null = null;
    if (displayWeight !== null && displayGoalWeight !== null) {
      const diff = Math.abs(displayWeight - displayGoalWeight);
      const roundedDiff = Number(diff.toFixed(1));
      if (roundedDiff === 0) {
        goalDiffText = "Goal reached! 🎉";
      } else {
        goalDiffText = `${roundedDiff} ${unit} to go`;
      }
    }

    return {
      totalWorkouts,
      thisWeekWorkouts,
      displayWeight,
      displayGoalWeight,
      weightTrend,
      weightTrendDelta,
      goalDiffText,
      totalExercises: data.exercises.length,
      totalRoutines: data.routines.length,
    };
  }, [
    data.workouts,
    activeGymSession,
    data.exercises.length,
    data.routines.length,
    data.bodyMetrics,
    profile,
    unit,
  ]);

  const activeRoutineDay = useMemo(() => {
    if (!activeGymSession?.routineId || !activeGymSession?.routineDayId) {
      return todayScheduleInfo?.day || null;
    }
    const routine = data.routines.find(
      (r) => r.id === activeGymSession.routineId,
    );
    return (
      routine?.days.find((d) => d.id === activeGymSession.routineDayId) ||
      todayScheduleInfo?.day ||
      null
    );
  }, [activeGymSession, data.routines, todayScheduleInfo]);

  // Active in-progress flow exercises
  const liveExercises: WorkoutExercise[] = useMemo(() => {
    if (activeGymSession?.exercises && activeGymSession.exercises.length > 0) {
      return activeGymSession.exercises;
    }
    if (activeRoutineDay?.exercises && activeRoutineDay.exercises.length > 0) {
      return activeRoutineDay.exercises.map((rEx, i) => {
        const exDetail = data.exercises.find((e) => e.id === rEx.exerciseId);
        const flags = getExerciseTrackingFlags(exDetail?.type);
        const isMachine = Boolean(exDetail?.isMachine);
        return {
          id: rEx.id || createId("workout-ex"),
          exerciseId: rEx.exerciseId,
          order: i + 1,
          supersetGroupId: null,
          notes: rEx.notes || "",
          sets: rEx.sets.map((s) => ({
            id: s.id || createId("set"),
            weight: flags.hasWeight
              ? s.targetWeight !== null
                ? s.targetWeight
                : isMachine
                  ? null
                  : 60
              : null,
            pin: flags.hasWeight
              ? s.targetPin !== null && s.targetPin !== undefined
                ? s.targetPin
                : isMachine
                  ? 6
                  : null
              : null,
            reps: flags.hasReps ? (s.targetReps ?? 10) : null,
            timeMinutes: flags.hasTime
              ? (s.targetTimeMinutes ?? s.targetTimeSeconds ?? 5)
              : null,
            timeSeconds: flags.hasTime
              ? (s.targetTimeMinutes ?? s.targetTimeSeconds ?? 5)
              : null,
            distance: flags.hasDistance ? (s.targetDistance ?? 1.0) : null,
            setType: s.setType || "normal",
            customSetName: s.customSetName || "",
            completed: false,
            notes: "",
          })),
        };
      });
    }
    return [];
  }, [activeGymSession, activeRoutineDay, data.exercises]);

  const currentExerciseIdx = activeGymSession?.currentExerciseIndex ?? 0;
  const currentEx = liveExercises[currentExerciseIdx] || null;
  const nextEx =
    currentExerciseIdx + 1 < liveExercises.length
      ? liveExercises[currentExerciseIdx + 1]
      : null;
  const currentExDetail = currentEx
    ? data.exercises.find((e) => e.id === currentEx.exerciseId)
    : null;
  const nextExDetail = nextEx
    ? data.exercises.find((e) => e.id === nextEx.exerciseId)
    : null;

  // In-memory workout projection for active session editing modal
  const activeWorkout = useMemo<Workout | null>(() => {
    if (!activeGymSession) return null;
    const startObj = new Date(activeGymSession.checkInTime);
    const startStr = `${String(startObj.getHours()).padStart(2, "0")}:${String(startObj.getMinutes()).padStart(2, "0")}`;

    const checkInMs = new Date(activeGymSession.checkInTime).getTime();
    const nowMs = Date.now();
    const liveElapsed = Math.max(1, Math.round((nowMs - checkInMs) / 60000));

    return {
      id: activeGymSession.workoutId || "active_live_workout",
      date: todayKeyStr,
      name: activeGymSession.workoutName || "Gym Workout Session",
      place: profile?.gymName?.trim() || "Gym",
      notes: "Auto-logged via Gym QR Check-in",
      routineId: activeGymSession.routineId || null,
      routineDayId: activeGymSession.routineDayId || null,
      startTime: startStr,
      endTime: null,
      startedAt: activeGymSession.checkInTime,
      completedAt: null,
      checkInTime: activeGymSession.checkInTime,
      checkOutTime: null,
      durationMinutes: liveElapsed,
      isAttendanceOnly: liveExercises.length === 0,
      exercises: liveExercises,
    };
  }, [activeGymSession, profile?.gymName, todayKeyStr, liveExercises]);

  const syncLiveExercisesToWorkout = (
    updatedExercises: WorkoutExercise[],
    nextCurrentIdx?: number,
  ) => {
    if (!activeGymSession || !profile) return;

    replaceData({
      ...data,
      profile: {
        ...profile,
        activeGymSession: {
          ...activeGymSession,
          exercises: updatedExercises,
          currentExerciseIndex:
            nextCurrentIdx !== undefined
              ? nextCurrentIdx
              : (activeGymSession.currentExerciseIndex ?? 0),
        },
      },
    });
  };

  const handleUpdateLiveSet = (
    setIdx: number,
    field: keyof WorkoutSet,
    value: unknown,
  ) => {
    if (!currentEx) return;
    const updatedExercises = [...liveExercises];
    const targetEx = { ...updatedExercises[currentExerciseIdx] };
    const updatedSets = [...targetEx.sets];

    updatedSets[setIdx] = {
      ...updatedSets[setIdx],
      [field]: value,
    };

    // Cascade autofill forward to subsequent sets
    if (
      field === "weight" ||
      field === "pin" ||
      field === "reps" ||
      field === "timeMinutes" ||
      field === "timeSeconds" ||
      field === "distance" ||
      field === "setType" ||
      field === "customSetName"
    ) {
      for (let i = setIdx + 1; i < updatedSets.length; i++) {
        updatedSets[i] = {
          ...updatedSets[i],
          [field]: value,
        };
      }
    }

    targetEx.sets = updatedSets;
    updatedExercises[currentExerciseIdx] = targetEx;
    syncLiveExercisesToWorkout(updatedExercises);
  };

  const handleAddLiveSet = () => {
    if (!currentEx) return;
    const updatedExercises = [...liveExercises];
    const targetEx = { ...updatedExercises[currentExerciseIdx] };
    const exDetail = data.exercises.find((e) => e.id === currentEx.exerciseId);
    const flags = getExerciseTrackingFlags(exDetail?.type);
    const isMachine = Boolean(exDetail?.isMachine);
    const lastSet = targetEx.sets[targetEx.sets.length - 1];

    const newSet: WorkoutSet = {
      id: createId("set"),
      weight: lastSet?.weight ?? (flags.hasWeight && !isMachine ? 60 : null),
      pin: lastSet?.pin ?? (flags.hasWeight && isMachine ? 6 : null),
      reps: lastSet?.reps ?? (flags.hasReps ? 10 : null),
      timeMinutes:
        lastSet?.timeMinutes ??
        lastSet?.timeSeconds ??
        (flags.hasTime ? 5 : null),
      timeSeconds:
        lastSet?.timeMinutes ??
        lastSet?.timeSeconds ??
        (flags.hasTime ? 5 : null),
      distance: lastSet?.distance ?? (flags.hasDistance ? 1.0 : null),
      setType: lastSet?.setType || "normal",
      customSetName: lastSet?.customSetName || "",
      completed: false,
      notes: "",
    };

    targetEx.sets = [...targetEx.sets, newSet];
    updatedExercises[currentExerciseIdx] = targetEx;
    syncLiveExercisesToWorkout(updatedExercises);
  };

  const handleRemoveLiveSet = (setIdx: number) => {
    if (!currentEx || currentEx.sets.length <= 1) return;
    const updatedExercises = [...liveExercises];
    const targetEx = { ...updatedExercises[currentExerciseIdx] };
    targetEx.sets = targetEx.sets.filter((_, i) => i !== setIdx);
    updatedExercises[currentExerciseIdx] = targetEx;
    syncLiveExercisesToWorkout(updatedExercises);
  };

  const handleToggleLiveLoadMode = (mode: "weight" | "pin") => {
    if (!currentEx) return;
    const updatedExercises = [...liveExercises];
    const targetEx = { ...updatedExercises[currentExerciseIdx] };
    targetEx.sets = targetEx.sets.map((s) => ({
      ...s,
      weight: mode === "weight" ? s.weight || 60 : null,
      pin: mode === "pin" ? s.pin || 6 : null,
    }));
    updatedExercises[currentExerciseIdx] = targetEx;
    syncLiveExercisesToWorkout(updatedExercises);
  };

  const handleCompleteCurrentExercise = () => {
    if (!currentEx) return;
    const updatedExercises = [...liveExercises];
    const targetEx = { ...updatedExercises[currentExerciseIdx] };

    targetEx.sets = targetEx.sets.map((s) => ({ ...s, completed: true }));
    updatedExercises[currentExerciseIdx] = targetEx;

    const nextIndex = currentExerciseIdx + 1;
    syncLiveExercisesToWorkout(updatedExercises, nextIndex);

    const completedName = currentExDetail?.name || "Exercise";
    const nextName = nextExDetail?.name;

    if (nextName) {
      setSessionToast(`✓ ${completedName} completed! Up next: ${nextName}`);
    } else {
      setSessionToast(
        `✓ ${completedName} completed! All routine exercises are finished!`,
      );
    }
    setTimeout(() => setSessionToast(null), 5000);
  };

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
    const isWorkoutCompleted = (w: Workout) => {
      if (w.checkInTime && !w.checkOutTime && !w.completedAt) return false;
      if (activeGymSession?.workoutId === w.id) return false;
      return true;
    };
    return [...(data.workouts || [])].filter(isWorkoutCompleted).slice(0, 4);
  }, [data.workouts, activeGymSession]);

  // Handle Gym Check-In (DOES NOT insert into data.workouts until checkout)
  const handleCheckIn = (_decodedText: string, timestamp: string) => {
    const checkInTime = timestamp || new Date().toISOString();
    const newWorkoutId = createId("workout");
    const plannedWorkoutName = todayScheduleInfo?.day
      ? `${todayScheduleInfo.routine.name} - ${todayScheduleInfo.day.name}`
      : "Gym Workout Session";

    if (!profile) return;

    const initialExercises: WorkoutExercise[] =
      todayScheduleInfo?.day?.exercises?.map((rEx, i) => {
        const exDetail = data.exercises.find((e) => e.id === rEx.exerciseId);
        const flags = getExerciseTrackingFlags(exDetail?.type);
        const isMachine = Boolean(exDetail?.isMachine);
        return {
          id: rEx.id || createId("workout-ex"),
          exerciseId: rEx.exerciseId,
          order: i + 1,
          supersetGroupId: null,
          notes: rEx.notes || "",
          sets: rEx.sets.map((s) => ({
            id: s.id || createId("set"),
            weight: flags.hasWeight
              ? s.targetWeight !== null
                ? s.targetWeight
                : isMachine
                  ? null
                  : 60
              : null,
            pin: flags.hasWeight
              ? s.targetPin !== null && s.targetPin !== undefined
                ? s.targetPin
                : isMachine
                  ? 6
                  : null
              : null,
            reps: flags.hasReps ? (s.targetReps ?? 10) : null,
            timeMinutes: flags.hasTime
              ? (s.targetTimeMinutes ?? s.targetTimeSeconds ?? 5)
              : null,
            timeSeconds: flags.hasTime
              ? (s.targetTimeMinutes ?? s.targetTimeSeconds ?? 5)
              : null,
            distance: flags.hasDistance ? (s.targetDistance ?? 1.0) : null,
            setType: s.setType || "normal",
            customSetName: s.customSetName || "",
            completed: false,
            notes: "",
          })),
        };
      }) || [];

    replaceData({
      ...data,
      profile: {
        ...profile,
        activeGymSession: {
          workoutId: newWorkoutId,
          checkInTime,
          routineId: todayScheduleInfo?.routine?.id || null,
          routineDayId: todayScheduleInfo?.day?.id || null,
          workoutName: plannedWorkoutName,
          currentExerciseIndex: 0,
          exercises: initialExercises,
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

  // Handle Gym Check-Out & Commit completed workout to data.workouts
  const handleCheckOut = (_decodedText: string, timestamp: string) => {
    if (!profile || !profile.activeGymSession) return;

    const activeSession = profile.activeGymSession;
    const checkInTime = activeSession.checkInTime;
    const checkOutTime = timestamp || new Date().toISOString();

    const startMs = new Date(checkInTime).getTime();
    const endMs = new Date(checkOutTime).getTime();
    const durationMinutes = Math.max(1, Math.round((endMs - startMs) / 60000));

    const workoutName = activeSession.workoutName || "Gym Workout Session";

    const startObj = new Date(checkInTime);
    const endObj = new Date(checkOutTime);
    const startStr = `${String(startObj.getHours()).padStart(2, "0")}:${String(startObj.getMinutes()).padStart(2, "0")}`;
    const endStr = `${String(endObj.getHours()).padStart(2, "0")}:${String(endObj.getMinutes()).padStart(2, "0")}`;

    const sessionExercises = activeSession.exercises || liveExercises || [];

    const completedWorkout: Workout = {
      id: activeSession.workoutId || createId("workout"),
      date: todayKey(),
      name: workoutName,
      place: profile.gymName?.trim() || "Gym",
      notes:
        sessionExercises.length > 0
          ? "Gym QR Session"
          : "Auto-logged via Gym QR Check-in & Check-out",
      routineId: activeSession.routineId || null,
      routineDayId: activeSession.routineDayId || null,
      startTime: startStr,
      endTime: endStr,
      startedAt: checkInTime,
      completedAt: checkOutTime,
      checkInTime,
      checkOutTime,
      durationMinutes,
      isAttendanceOnly: sessionExercises.length === 0,
      exercises: sessionExercises,
    };

    const cleanExisting = (data.workouts || []).filter(
      (w) =>
        w.id !== completedWorkout.id &&
        (!w.checkInTime || w.checkOutTime || w.completedAt),
    );

    replaceData({
      ...data,
      profile: {
        ...profile,
        activeGymSession: null,
      },
      workouts: [completedWorkout, ...cleanExisting],
    });

    setSessionToast(
      `✓ Checked out! Recorded ${durationMinutes} min workout session in your history.`,
    );
    setTimeout(() => setSessionToast(null), 6000);
  };

  // Handle Cancel / Discard active session
  const handleCancelSession = () => {
    if (!profile) return;
    replaceData({
      ...data,
      profile: {
        ...profile,
        activeGymSession: null,
      },
      workouts: (data.workouts || []).filter(
        (w) =>
          w.id !== activeGymSession?.workoutId &&
          (!w.checkInTime || w.checkOutTime || w.completedAt),
      ),
    });
    setSessionToast("Gym session cancelled.");
    setTimeout(() => setSessionToast(null), 4000);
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
        <Card className="rounded-xl border-2 border-emerald-500/60 bg-linear-to-r from-emerald-500/10 via-card to-card p-4 sm:p-5 shadow-xs overflow-hidden space-y-4">
          {/* Top Session Status & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-500/20 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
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

              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <h3 className="text-base font-bold text-foreground">
                  {activeGymSession.workoutName || "Active Gym Workout"}
                </h3>
                <span className="text-xs text-muted-foreground">·</span>
                <p className="text-xs text-muted-foreground">
                  Checked in at{" "}
                  {new Date(activeGymSession.checkInTime).toLocaleTimeString(
                    "en-US",
                    { hour: "2-digit", minute: "2-digit", hour12: true },
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <NewWorkoutDialog
                workoutToEdit={activeWorkout || undefined}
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

              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancelSession}
                className="text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              >
                Cancel Session
              </Button>
            </div>
          </div>

          {/* Routine Exercise Progress Bar & Next Exercise Indicator */}
          {liveExercises.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Exercise{" "}
                  {Math.min(currentExerciseIdx + 1, liveExercises.length)} of{" "}
                  {liveExercises.length}
                </span>
                {nextEx ? (
                  <span className="truncate max-w-50 sm:max-w-xs text-right text-xs">
                    Next:{" "}
                    <span className="font-medium text-foreground">
                      {nextExDetail?.name}
                    </span>
                  </span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium text-xs">
                    Final Exercise
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full rounded-full bg-muted/60 dark:bg-muted/40 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (Math.min(currentExerciseIdx, liveExercises.length) /
                        liveExercises.length) *
                        100,
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Current Active Exercise Interactive Card */}
          {currentEx ? (
            <div className="rounded-xl border border-border bg-card p-4 space-y-3.5 shadow-xs">
              {/* Exercise Header */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary font-mono">
                      {currentExerciseIdx + 1}
                    </span>
                    <h4 className="text-base font-bold text-foreground">
                      {currentExDetail?.name || "Current Exercise"}
                    </h4>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {currentExDetail?.primaryMuscles?.[0] ||
                        currentExDetail?.categoryId ||
                        "General"}
                    </Badge>
                    {currentExDetail?.isMachine && (
                      <Badge className="text-[10px] bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30">
                        Machine
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Workout:{" "}
                    <span className="font-semibold text-foreground">
                      {activeGymSession.workoutName || "Routine Workout"}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Load Mode Selector (Only if exercise tracks weight) */}
                  {(() => {
                    const exDetail = data.exercises.find(
                      (e) => e.id === currentEx.exerciseId,
                    );
                    const flags = getExerciseTrackingFlags(exDetail?.type);

                    if (!flags.hasWeight) return null;

                    return (
                      <div className="flex items-center rounded-lg border bg-muted/30 p-0.5">
                        <Button
                          type="button"
                          variant={
                            currentEx.sets.some(
                              (s) =>
                                s.pin !== null &&
                                s.pin !== undefined &&
                                s.pin > 0,
                            )
                              ? "ghost"
                              : "default"
                          }
                          size="xs"
                          onClick={() => handleToggleLiveLoadMode("weight")}
                          className="h-6 text-[10px] gap-1 px-2 font-medium"
                        >
                          <Scale className="size-2.5" />
                          Weight ({unit})
                        </Button>
                        <Button
                          type="button"
                          variant={
                            currentEx.sets.some(
                              (s) =>
                                s.pin !== null &&
                                s.pin !== undefined &&
                                s.pin > 0,
                            )
                              ? "default"
                              : "ghost"
                          }
                          size="xs"
                          onClick={() => handleToggleLiveLoadMode("pin")}
                          className="h-6 text-[10px] gap-1 px-2 font-medium"
                        >
                          <Cog className="size-2.5" />
                          Pin #
                        </Button>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Sets Table Header */}
              {(() => {
                const exDetail = data.exercises.find(
                  (e) => e.id === currentEx.exerciseId,
                );
                const flags = getExerciseTrackingFlags(exDetail?.type);
                const isStandardWeightReps =
                  flags.hasWeight &&
                  flags.hasReps &&
                  !flags.hasDistance &&
                  !flags.hasTime;

                return (
                  <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                    <span className="col-span-1 text-center">Set</span>

                    {/* time_only */}
                    {flags.hasTime &&
                      !flags.hasWeight &&
                      !flags.hasReps &&
                      !flags.hasDistance && (
                        <span className="col-span-6 flex items-center gap-1 text-primary">
                          <Timer className="size-3" /> Logged Time
                        </span>
                      )}

                    {/* reps_only */}
                    {flags.hasReps &&
                      !flags.hasWeight &&
                      !flags.hasTime &&
                      !flags.hasDistance && (
                        <span className="col-span-6">Target Reps</span>
                      )}

                    {/* distance_only */}
                    {flags.hasDistance &&
                      !flags.hasWeight &&
                      !flags.hasReps &&
                      !flags.hasTime && (
                        <span className="col-span-6 flex items-center gap-1 text-primary">
                          <Compass className="size-3" /> Distance
                        </span>
                      )}

                    {/* weight_only */}
                    {flags.hasWeight &&
                      !flags.hasReps &&
                      !flags.hasTime &&
                      !flags.hasDistance && (
                        <span className="col-span-6">
                          {currentEx.sets.some(
                            (s) =>
                              s.pin !== null &&
                              s.pin !== undefined &&
                              s.pin > 0,
                          )
                            ? "Pin Number"
                            : `Weight (${unit})`}
                        </span>
                      )}

                    {/* distance_time */}
                    {flags.hasDistance &&
                      flags.hasTime &&
                      !flags.hasWeight &&
                      !flags.hasReps && (
                        <>
                          <span className="col-span-3 flex items-center gap-1">
                            <Compass className="size-3 text-primary" /> Dist
                          </span>
                          <span className="col-span-3 flex items-center gap-1">
                            <Timer className="size-3 text-primary" /> Time
                          </span>
                        </>
                      )}

                    {/* weight_time */}
                    {flags.hasWeight && flags.hasTime && !flags.hasReps && (
                      <>
                        <span className="col-span-3">
                          {currentEx.sets.some(
                            (s) =>
                              s.pin !== null &&
                              s.pin !== undefined &&
                              s.pin > 0,
                          )
                            ? "Pin #"
                            : `Weight (${unit})`}
                        </span>
                        <span className="col-span-3 flex items-center gap-1">
                          <Timer className="size-3 text-primary" /> Time
                        </span>
                      </>
                    )}

                    {/* weight_distance */}
                    {flags.hasWeight &&
                      flags.hasDistance &&
                      !flags.hasReps &&
                      !flags.hasTime && (
                        <>
                          <span className="col-span-3">
                            {currentEx.sets.some(
                              (s) =>
                                s.pin !== null &&
                                s.pin !== undefined &&
                                s.pin > 0,
                            )
                              ? "Pin #"
                              : `Weight (${unit})`}
                          </span>
                          <span className="col-span-3 flex items-center gap-1">
                            <Compass className="size-3 text-primary" /> Dist
                          </span>
                        </>
                      )}

                    {/* weight_reps_distance */}
                    {flags.hasWeight && flags.hasReps && flags.hasDistance && (
                      <>
                        <span className="col-span-2">
                          {currentEx.sets.some(
                            (s) =>
                              s.pin !== null &&
                              s.pin !== undefined &&
                              s.pin > 0,
                          )
                            ? "Pin"
                            : "Wt"}
                        </span>
                        <span className="col-span-2">Reps</span>
                        <span className="col-span-2">Dist</span>
                      </>
                    )}

                    {/* standard weight_reps */}
                    {isStandardWeightReps && (
                      <>
                        <span className="col-span-3">
                          {currentEx.sets.some(
                            (s) =>
                              s.pin !== null &&
                              s.pin !== undefined &&
                              s.pin > 0,
                          )
                            ? "Pin Number"
                            : `Weight (${unit})`}
                        </span>
                        <span className="col-span-3">Target Reps</span>
                      </>
                    )}

                    <span
                      className={
                        isStandardWeightReps ? "col-span-4" : "col-span-4"
                      }
                    >
                      Set Type
                    </span>
                    <span className="col-span-1 text-right">Del</span>
                  </div>
                );
              })()}

              {/* Sets Rows */}
              <div className="space-y-1.5">
                {currentEx.sets.map((set, sIdx) => {
                  const exDetail = data.exercises.find(
                    (e) => e.id === currentEx.exerciseId,
                  );
                  const flags = getExerciseTrackingFlags(exDetail?.type);
                  const isPinMode =
                    set.pin !== null && set.pin !== undefined && set.pin > 0;
                  const isStandardWeightReps =
                    flags.hasWeight &&
                    flags.hasReps &&
                    !flags.hasDistance &&
                    !flags.hasTime;

                  return (
                    <div
                      key={set.id || sIdx}
                      className="grid grid-cols-12 gap-2 items-center rounded-lg bg-muted/15 p-1.5 border border-border/50"
                    >
                      <div className="col-span-1 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveSet(
                              sIdx,
                              "completed",
                              !set.completed,
                            )
                          }
                          className={`flex size-6 items-center justify-center rounded-md text-[11px] font-bold transition-all ${
                            set.completed
                              ? "bg-emerald-500 text-white shadow-2xs"
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                          title={
                            set.completed
                              ? "Completed (Click to uncheck)"
                              : "Click to mark set completed"
                          }
                        >
                          {set.completed ? "✓" : sIdx + 1}
                        </button>
                      </div>

                      {/* time_only */}
                      {flags.hasTime &&
                        !flags.hasWeight &&
                        !flags.hasReps &&
                        !flags.hasDistance && (
                          <div className="col-span-6 relative flex items-center">
                            <Input
                              type="number"
                              step="0.5"
                              min="0.5"
                              placeholder="5"
                              className="h-8 text-xs font-mono font-semibold pr-8"
                              value={
                                set.timeMinutes !== null &&
                                set.timeMinutes !== undefined
                                  ? String(set.timeMinutes)
                                  : set.timeSeconds !== null &&
                                      set.timeSeconds !== undefined
                                    ? String(set.timeSeconds)
                                    : ""
                              }
                              onChange={(e) => {
                                const val = e.target.value
                                  ? Number(e.target.value)
                                  : null;
                                handleUpdateLiveSet(sIdx, "timeMinutes", val);
                                handleUpdateLiveSet(sIdx, "timeSeconds", val);
                              }}
                            />
                            <span className="absolute right-2 text-[10px] text-muted-foreground font-medium pointer-events-none">
                              min
                            </span>
                          </div>
                        )}

                      {/* reps_only */}
                      {flags.hasReps &&
                        !flags.hasWeight &&
                        !flags.hasTime &&
                        !flags.hasDistance && (
                          <div className="col-span-6 relative flex items-center">
                            <Input
                              type="number"
                              min="0"
                              max="1000"
                              placeholder="Reps"
                              className="h-8 text-xs font-mono font-semibold pr-9"
                              value={
                                set.reps !== null && set.reps !== undefined
                                  ? String(set.reps)
                                  : ""
                              }
                              onChange={(e) =>
                                handleUpdateLiveSet(
                                  sIdx,
                                  "reps",
                                  Number(e.target.value) || 0,
                                )
                              }
                            />
                            <span className="absolute right-2 text-[10px] text-muted-foreground font-medium pointer-events-none">
                              reps
                            </span>
                          </div>
                        )}

                      {/* distance_only */}
                      {flags.hasDistance &&
                        !flags.hasWeight &&
                        !flags.hasReps &&
                        !flags.hasTime && (
                          <div className="col-span-6 relative flex items-center">
                            <Input
                              type="number"
                              step="0.1"
                              min="0.1"
                              placeholder="1.0"
                              className="h-8 text-xs font-mono font-semibold pr-7"
                              value={
                                set.distance !== null &&
                                set.distance !== undefined
                                  ? String(set.distance)
                                  : ""
                              }
                              onChange={(e) =>
                                handleUpdateLiveSet(
                                  sIdx,
                                  "distance",
                                  e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                )
                              }
                            />
                            <span className="absolute right-2 text-[10px] text-muted-foreground font-medium pointer-events-none">
                              km
                            </span>
                          </div>
                        )}

                      {/* weight_only */}
                      {flags.hasWeight &&
                        !flags.hasReps &&
                        !flags.hasTime &&
                        !flags.hasDistance && (
                          <div className="col-span-6">
                            {isPinMode ? (
                              <Input
                                type="number"
                                min="1"
                                max="50"
                                placeholder="Pin #"
                                className="h-8 text-xs font-mono font-semibold"
                                value={
                                  set.pin !== null && set.pin !== undefined
                                    ? String(set.pin)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "pin",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            ) : (
                              <Input
                                type="number"
                                step="0.5"
                                min="0"
                                max="2000"
                                placeholder={unit}
                                className="h-8 text-xs font-mono font-semibold"
                                value={
                                  set.weight !== null &&
                                  set.weight !== undefined
                                    ? String(set.weight)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "weight",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            )}
                          </div>
                        )}

                      {/* distance_time */}
                      {flags.hasDistance &&
                        flags.hasTime &&
                        !flags.hasWeight &&
                        !flags.hasReps && (
                          <>
                            <div className="col-span-3 relative flex items-center">
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="1.0"
                                className="h-8 text-xs pr-7"
                                value={
                                  set.distance !== null &&
                                  set.distance !== undefined
                                    ? String(set.distance)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "distance",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                              <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                km
                              </span>
                            </div>
                            <div className="col-span-3 relative flex items-center">
                              <Input
                                type="number"
                                step="0.5"
                                placeholder="5"
                                className="h-8 text-xs pr-7"
                                value={
                                  set.timeMinutes !== null &&
                                  set.timeMinutes !== undefined
                                    ? String(set.timeMinutes)
                                    : set.timeSeconds !== null &&
                                        set.timeSeconds !== undefined
                                      ? String(set.timeSeconds)
                                      : ""
                                }
                                onChange={(e) => {
                                  const val = e.target.value
                                    ? Number(e.target.value)
                                    : null;
                                  handleUpdateLiveSet(sIdx, "timeMinutes", val);
                                  handleUpdateLiveSet(sIdx, "timeSeconds", val);
                                }}
                              />
                              <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                min
                              </span>
                            </div>
                          </>
                        )}

                      {/* weight_time */}
                      {flags.hasWeight && flags.hasTime && !flags.hasReps && (
                        <>
                          <div className="col-span-3">
                            {isPinMode ? (
                              <Input
                                type="number"
                                placeholder="Pin #"
                                className="h-8 text-xs"
                                value={
                                  set.pin !== null && set.pin !== undefined
                                    ? String(set.pin)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "pin",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            ) : (
                              <Input
                                type="number"
                                step="0.5"
                                placeholder={unit}
                                className="h-8 text-xs"
                                value={
                                  set.weight !== null &&
                                  set.weight !== undefined
                                    ? String(set.weight)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "weight",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            )}
                          </div>
                          <div className="col-span-3 relative flex items-center">
                            <Input
                              type="number"
                              step="0.5"
                              placeholder="5"
                              className="h-8 text-xs pr-7"
                              value={
                                set.timeMinutes !== null &&
                                set.timeMinutes !== undefined
                                  ? String(set.timeMinutes)
                                  : set.timeSeconds !== null &&
                                      set.timeSeconds !== undefined
                                    ? String(set.timeSeconds)
                                    : ""
                              }
                              onChange={(e) => {
                                const val = e.target.value
                                  ? Number(e.target.value)
                                  : null;
                                handleUpdateLiveSet(sIdx, "timeMinutes", val);
                                handleUpdateLiveSet(sIdx, "timeSeconds", val);
                              }}
                            />
                            <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                              min
                            </span>
                          </div>
                        </>
                      )}

                      {/* weight_distance */}
                      {flags.hasWeight &&
                        flags.hasDistance &&
                        !flags.hasReps &&
                        !flags.hasTime && (
                          <>
                            <div className="col-span-3">
                              {isPinMode ? (
                                <Input
                                  type="number"
                                  placeholder="Pin #"
                                  className="h-8 text-xs"
                                  value={
                                    set.pin !== null && set.pin !== undefined
                                      ? String(set.pin)
                                      : ""
                                  }
                                  onChange={(e) =>
                                    handleUpdateLiveSet(
                                      sIdx,
                                      "pin",
                                      e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                    )
                                  }
                                />
                              ) : (
                                <Input
                                  type="number"
                                  step="0.5"
                                  placeholder={unit}
                                  className="h-8 text-xs"
                                  value={
                                    set.weight !== null &&
                                    set.weight !== undefined
                                      ? String(set.weight)
                                      : ""
                                  }
                                  onChange={(e) =>
                                    handleUpdateLiveSet(
                                      sIdx,
                                      "weight",
                                      e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                    )
                                  }
                                />
                              )}
                            </div>
                            <div className="col-span-3 relative flex items-center">
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="1.0"
                                className="h-8 text-xs pr-7"
                                value={
                                  set.distance !== null &&
                                  set.distance !== undefined
                                    ? String(set.distance)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "distance",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                              <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                km
                              </span>
                            </div>
                          </>
                        )}

                      {/* weight_reps_distance */}
                      {flags.hasWeight &&
                        flags.hasReps &&
                        flags.hasDistance && (
                          <>
                            <div className="col-span-2">
                              {isPinMode ? (
                                <Input
                                  type="number"
                                  placeholder="Pin"
                                  className="h-8 text-xs"
                                  value={
                                    set.pin !== null && set.pin !== undefined
                                      ? String(set.pin)
                                      : ""
                                  }
                                  onChange={(e) =>
                                    handleUpdateLiveSet(
                                      sIdx,
                                      "pin",
                                      e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                    )
                                  }
                                />
                              ) : (
                                <Input
                                  type="number"
                                  step="0.5"
                                  placeholder={unit}
                                  className="h-8 text-xs"
                                  value={
                                    set.weight !== null &&
                                    set.weight !== undefined
                                      ? String(set.weight)
                                      : ""
                                  }
                                  onChange={(e) =>
                                    handleUpdateLiveSet(
                                      sIdx,
                                      "weight",
                                      e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                    )
                                  }
                                />
                              )}
                            </div>
                            <div className="col-span-2">
                              <Input
                                type="number"
                                placeholder="Reps"
                                className="h-8 text-xs"
                                value={
                                  set.reps !== null && set.reps !== undefined
                                    ? String(set.reps)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "reps",
                                    Number(e.target.value) || 0,
                                  )
                                }
                              />
                            </div>
                            <div className="col-span-2">
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="km"
                                className="h-8 text-xs"
                                value={
                                  set.distance !== null &&
                                  set.distance !== undefined
                                    ? String(set.distance)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "distance",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            </div>
                          </>
                        )}

                      {/* standard weight_reps */}
                      {isStandardWeightReps && (
                        <>
                          <div className="col-span-3">
                            {isPinMode ? (
                              <Input
                                type="number"
                                min="1"
                                max="50"
                                placeholder="Pin #"
                                className="h-8 text-xs font-mono font-semibold"
                                value={
                                  set.pin !== null && set.pin !== undefined
                                    ? String(set.pin)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "pin",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            ) : (
                              <Input
                                type="number"
                                step="0.5"
                                min="0"
                                max="2000"
                                placeholder={unit}
                                className="h-8 text-xs font-mono font-semibold"
                                value={
                                  set.weight !== null &&
                                  set.weight !== undefined
                                    ? String(set.weight)
                                    : ""
                                }
                                onChange={(e) =>
                                  handleUpdateLiveSet(
                                    sIdx,
                                    "weight",
                                    e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                  )
                                }
                              />
                            )}
                          </div>

                          <div className="col-span-3">
                            <Input
                              type="number"
                              min="0"
                              max="1000"
                              placeholder="Reps"
                              className="h-8 text-xs"
                              value={
                                set.reps !== null && set.reps !== undefined
                                  ? String(set.reps)
                                  : ""
                              }
                              onChange={(e) =>
                                handleUpdateLiveSet(
                                  sIdx,
                                  "reps",
                                  Number(e.target.value) || 0,
                                )
                              }
                            />
                          </div>
                        </>
                      )}

                      {/* Set Type Dropdown */}
                      <div className="col-span-4">
                        <Select
                          value={set.setType || "normal"}
                          onValueChange={(val) =>
                            handleUpdateLiveSet(sIdx, "setType", val as SetType)
                          }
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <span className="capitalize">
                              {set.setType || "Normal"}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="warmup">Warmup</SelectItem>
                            <SelectItem value="drop">Drop Set</SelectItem>
                            <SelectItem value="failure">Failure</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Delete Set */}
                      <div className="col-span-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={currentEx.sets.length <= 1}
                          onClick={() => handleRemoveLiveSet(sIdx)}
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete Set"
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Toolbar & Complete Exercise Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddLiveSet}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Plus className="size-3" />
                  Add Set
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleCompleteCurrentExercise}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-xs w-full sm:w-auto"
                >
                  <CheckCircle2 className="size-4 shrink-0" />
                  {nextEx
                    ? "Complete & Next Exercise"
                    : "Complete & Finish Routine"}
                </Button>
              </div>
            </div>
          ) : liveExercises.length > 0 ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-2">
              <CheckCircle2 className="size-8 text-emerald-400 mx-auto" />
              <h4 className="text-sm font-bold text-foreground">
                🎉 All {liveExercises.length} Routine Exercises Completed!
              </h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Great workout! Scan the exit QR code to finish.
              </p>
            </div>
          ) : null}
        </Card>
      )}

      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-xl border bg-linear-to-r from-card via-card to-primary/5 p-6 shadow-sm">
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <div
                suppressHydrationWarning
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Calendar className="size-3 text-muted-foreground" />
                <span>{liveDateString || "Today"}</span>
                <span className="text-muted-foreground/40">·</span>
                <div
                  suppressHydrationWarning
                  className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/70 shadow-2xs"
                >
                  <Clock className="size-3 text-primary animate-pulse" />
                  <span>{liveTimeString || "--:--"}</span>
                </div>
              </div>
            </div>
            <h1
              suppressHydrationWarning
              className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground"
            >
              {greeting}, {profile?.firstName || "Athlete"}.
            </h1>
            <p className="text-xs text-muted-foreground max-w-xl">
              Consistency builds strength. Track your lifts, conquer your goals,
              and push your limits today.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!activeGymSession && (
              <>
                <Button
                  variant="default"
                  onClick={handleCheckInClick}
                  className="gap-2 shadow-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <QrCode className="size-4" />
                  Gym Check-In
                </Button>

                <NewWorkoutDialog
                  trigger={
                    <Button
                      variant="outline"
                      className="gap-2 shadow-xs font-medium"
                    >
                      <Dumbbell className="size-4" />
                      Log Workout
                    </Button>
                  }
                />
              </>
            )}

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
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {/* Metric 1: Workouts This Week */}
        <Card className="rounded-xl border bg-card p-3 sm:p-4 transition-all hover:border-primary/40 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
                Workouts
              </span>
              <div className="flex size-6 sm:size-7 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                <Flame className="size-3.5 sm:size-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold tracking-tight font-mono text-foreground">
                {stats.thisWeekWorkouts}
              </span>
              <span className="text-[10px] sm:text-xs text-muted-foreground">
                this week
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {stats.totalWorkouts} all-time logged
          </p>
        </Card>

        {/* Metric 2: Body Weight Tracker */}
        <Card
          onClick={() => onNavigate("analysis")}
          className="rounded-xl border bg-card p-3 sm:p-4 transition-all hover:border-primary/40 shadow-xs cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors truncate">
                Body Weight
              </span>
              <div className="flex size-6 sm:size-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all shrink-0">
                <Scale className="size-3.5 sm:size-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold tracking-tight font-mono text-foreground">
                {stats.displayWeight ? `${stats.displayWeight}` : "—"}
              </span>
              <span className="text-[10px] sm:text-xs text-muted-foreground">
                {unit}
              </span>
              {stats.weightTrend === "up" && (
                <span
                  className="inline-flex items-center text-xs font-semibold text-amber-500 ml-0.5"
                  title={`Weight increased by ${stats.weightTrendDelta ?? ""}${unit} from previous record`}
                >
                  <TrendingUp className="size-3.5" />
                </span>
              )}
              {stats.weightTrend === "down" && (
                <span
                  className="inline-flex items-center text-xs font-semibold text-emerald-500 ml-0.5"
                  title={`Weight decreased by ${stats.weightTrendDelta ?? ""}${unit} from previous record`}
                >
                  <TrendingDown className="size-3.5" />
                </span>
              )}
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] text-muted-foreground gap-1">
            <span className="truncate">
              Target:{" "}
              {stats.displayGoalWeight
                ? `${stats.displayGoalWeight} ${unit}`
                : "—"}
            </span>
            {stats.goalDiffText && (
              <span className="font-medium text-foreground text-[9px] sm:text-[10px] shrink-0">
                {stats.goalDiffText}
              </span>
            )}
          </div>
        </Card>

        {/* Metric 3: Daily Steps Target & Quick Logger */}
        <Card
          onClick={() => setIsStepDialogOpen(true)}
          className="rounded-xl border bg-card p-3 sm:p-4 transition-all hover:border-primary/40 shadow-xs cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors truncate">
                Daily Steps
              </span>
              <div className="flex size-6 sm:size-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0">
                <Footprints className="size-3.5 sm:size-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-1 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold tracking-tight font-mono text-foreground">
                {todaySteps > 0 ? todaySteps.toLocaleString() : "0"}
              </span>
              <span className="text-[10px] sm:text-xs text-muted-foreground font-mono truncate">
                / {targetSteps.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="mt-1.5 space-y-1">
            <div className="h-1.5 w-full rounded-full bg-muted/40 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${stepProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-muted-foreground pt-0.5">
              <span>{stepProgress}% of goal</span>
              <span className="text-primary font-semibold group-hover:underline">
                + Log
              </span>
            </div>
          </div>
        </Card>

        {/* Metric 4: Library & Routines */}
        <Card className="rounded-xl border bg-card p-3 sm:p-4 transition-all hover:border-primary/40 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
                Exercises & Splits
              </span>
              <div className="flex size-6 sm:size-7 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                <Trophy className="size-3.5 sm:size-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold tracking-tight font-mono text-foreground">
                {stats.totalExercises}
              </span>
              <span className="text-[10px] sm:text-xs text-muted-foreground">
                exercises
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {stats.totalRoutines} active routines
            {data.routines.filter((r) => r.isActive).length > 0
              ? `Active: ${data.routines.find((r) => r.isActive)?.name}`
              : data.programs?.some((p) => p.isActive)
                ? `Active: ${data.programs.find((p) => p.isActive)?.name}`
                : `${data.routines.length} total routines`}
          </p>
        </Card>
      </div>

      {/* TODAY'S SCHEDULED WORKOUT CARD */}
      {todayScheduleInfo && (
        <Card
          data-tour="today-workout"
          className={`rounded-xl border p-4 sm:p-5 shadow-xs overflow-hidden ${
            todayScheduleInfo.completedTodayWorkout
              ? "border-emerald-500/40 bg-gradient-to-r from-card via-card to-emerald-500/10"
              : "border-primary/30 bg-gradient-to-r from-card via-card to-primary/5"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold uppercase tracking-wider text-primary border-primary/30 py-0"
                >
                  {todayDayOfWeek}
                </Badge>
                {todayScheduleInfo.programWeekInfo ? (
                  <Badge
                    variant="secondary"
                    className="text-[10px] font-semibold py-0 text-foreground bg-primary/10 border border-primary/20"
                  >
                    Program: {todayScheduleInfo.programWeekInfo.program?.name} ·
                    W{todayScheduleInfo.programWeekInfo.weekNumber}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {todayScheduleInfo.routine.name}
                  </span>
                )}
                {todayScheduleInfo.completedTodayWorkout && (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-bold py-0 gap-1 font-mono">
                    <CheckCircle2 className="size-3" />
                    Completed Today
                  </Badge>
                )}
                {activeGymSession &&
                  !todayScheduleInfo.completedTodayWorkout && (
                    <Badge className="bg-emerald-500/15 text-emerald-500 text-[10px] py-0 font-mono">
                      🟢 Active Session ({elapsedMinutes}m)
                    </Badge>
                  )}
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  {todayScheduleInfo.completedTodayWorkout ? (
                    <>
                      <CheckCircle2 className="size-5 text-emerald-500 shrink-0" />
                      {todayScheduleInfo.day?.name || "Completed Workout"}
                    </>
                  ) : todayScheduleInfo.day ? (
                    <>
                      <Dumbbell className="size-5 text-primary shrink-0" />
                      {todayScheduleInfo.day.name}
                    </>
                  ) : todayScheduleInfo.isRest ? (
                    <>Rest & Recovery</>
                  ) : (
                    <>No Workout Assigned</>
                  )}
                </h3>
                {todayScheduleInfo.day?.notes && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                    {todayScheduleInfo.day.notes}
                  </p>
                )}
              </div>

              {todayScheduleInfo.completedTodayWorkout ? (
                <div className="flex items-center gap-2.5 text-xs text-muted-foreground pt-0.5 flex-wrap">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Finished in{" "}
                    {todayScheduleInfo.completedTodayWorkout.durationMinutes ||
                      25}{" "}
                    mins
                  </span>
                  <span>·</span>
                  <span>
                    {todayScheduleInfo.completedTodayWorkout.exercises
                      ?.length || 0}{" "}
                    exercises
                  </span>
                  <span>·</span>
                  <span>
                    {todayScheduleInfo.completedTodayWorkout.exercises?.reduce(
                      (acc, ex) => acc + (ex.sets?.length || 0),
                      0,
                    ) || 0}{" "}
                    sets
                  </span>
                  {(todayScheduleInfo.completedTodayWorkout.completedAt ||
                    todayScheduleInfo.completedTodayWorkout.checkOutTime) && (
                    <>
                      <span>·</span>
                      <span>
                        Done at{" "}
                        {new Date(
                          todayScheduleInfo.completedTodayWorkout.completedAt ||
                            todayScheduleInfo.completedTodayWorkout
                              .checkOutTime!,
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </span>
                    </>
                  )}
                </div>
              ) : todayScheduleInfo.day ? (
                <div className="flex items-center gap-3 text-xs text-muted-foreground pt-0.5">
                  <span>
                    {todayScheduleInfo.day.exercises.length} exercises
                  </span>
                  <span>·</span>
                  <span>
                    {todayScheduleInfo.day.exercises.reduce(
                      (acc, ex) => acc + (ex.sets?.length || 0),
                      0,
                    )}{" "}
                    sets
                  </span>
                  <span>·</span>
                  <span>
                    ~{todayScheduleInfo.day.exercises.length * 7} mins
                  </span>
                </div>
              ) : null}
            </div>

            {/* Actions for Today's Card */}
            {todayScheduleInfo.completedTodayWorkout ? (
              <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigate("workouts")}
                  className="gap-1.5 text-xs font-semibold"
                >
                  View in Workouts
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            ) : (
              !activeGymSession &&
              todayScheduleInfo.day && (
                <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                  <Button
                    onClick={() =>
                      setActiveSessionToStart({
                        routineId: todayScheduleInfo.routine.id,
                        routineDayId: todayScheduleInfo.day!.id,
                        dayName: todayScheduleInfo.day!.name,
                        routineName: todayScheduleInfo.routine.name,
                      })
                    }
                    className="gap-2 font-semibold shadow-xs"
                  >
                    <Dumbbell className="size-4" />
                    Start Workout
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => onNavigate("routines")}
                    className="text-xs gap-1"
                  >
                    View Split
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              )
            )}
          </div>

          {/* If Completed: Show friendly message that today's routine workout is done */}
          {todayScheduleInfo.completedTodayWorkout ? (
            <div className="mt-3.5 pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 text-foreground font-medium">
                <span>🎉</span>
                <span>
                  Today&apos;s routine workout done! You can add extra workouts
                  anytime from the Workouts tab.
                </span>
              </span>
            </div>
          ) : (
            /* If Not Yet Completed: Clean Exercise Preview Chips */
            todayScheduleInfo.day &&
            todayScheduleInfo.day.exercises.length > 0 && (
              <div className="mt-3.5 pt-3 border-t flex items-center gap-1.5 flex-wrap text-xs">
                <span className="text-muted-foreground text-[11px] font-medium mr-1">
                  Lineup:
                </span>
                {todayScheduleInfo.day.exercises.slice(0, 4).map((rEx, i) => {
                  const exDetail = data.exercises.find(
                    (e) => e.id === rEx.exerciseId,
                  );
                  return (
                    <span
                      key={rEx.id || i}
                      className="inline-flex items-center rounded-md bg-muted/40 px-2 py-0.5 text-[11px] text-foreground font-medium"
                    >
                      {exDetail?.name || "Exercise"}
                    </span>
                  );
                })}
                {todayScheduleInfo.day.exercises.length > 4 && (
                  <span className="text-[11px] text-muted-foreground font-medium">
                    +{todayScheduleInfo.day.exercises.length - 4} more
                  </span>
                )}
              </div>
            )
          )}
        </Card>
      )}

      {/* TODAY'S NUTRITION & MACROS SNAPSHOT */}
      <Card
        data-tour="nutrition-tracker"
        className="rounded-xl border bg-card p-4 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <UtensilsCrossed className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-foreground">
                  Today&apos;s Nutrition & Macros
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  {todayNutrition.calories} /{" "}
                  {profile?.nutritionGoals?.targetCalories || 2200} kcal
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                <span>
                  P: {todayNutrition.protein}g /{" "}
                  {profile?.nutritionGoals?.targetProtein || 150}g
                </span>
                <span className="mx-1.5 opacity-40">·</span>
                <span>
                  C: {todayNutrition.carbs}g /{" "}
                  {profile?.nutritionGoals?.targetCarbs || 220}g
                </span>
                <span className="mx-1.5 opacity-40">·</span>
                <span>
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
            onClick={() => onNavigate("food-log")}
            className="gap-1 text-xs shrink-0 self-start sm:self-auto"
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
              Session Training Time
            </CardTitle>
            <CardDescription className="text-xs">
              Weekly training volume distribution by day.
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
            onClick={() => onNavigate("workouts")}
            className="text-xs text-primary hover:text-primary gap-1"
          >
            View All Workouts
            <ChevronRight className="size-3.5" />
          </Button>
        </div>

        {recentWorkouts.length === 0 ? (
          <Card className="rounded-xl border bg-card p-6 text-center shadow-xs">
            <p className="text-xs text-muted-foreground">
              No workouts logged yet.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentWorkouts.map((w) => {
              const exercisesList = w.exercises || [];
              let totalSets = 0;
              exercisesList.forEach((ex) => {
                totalSets += ex.sets?.length || 0;
              });
              return (
                <Card
                  key={w.id}
                  className="rounded-xl border bg-card p-3.5 shadow-2xs hover:border-primary/40 transition-all cursor-pointer"
                  onClick={() => onNavigate("workouts")}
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
                      <span>{exercisesList.length} exercises</span>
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

      {/* Alert Dialog if Gym Entry QR is not registered in Settings */}
      <AlertDialog
        open={isMissingQrAlertOpen}
        onOpenChange={setIsMissingQrAlertOpen}
      >
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-1">
              <QrCode className="size-5" />
            </div>
            <AlertDialogTitle className="text-center">
              Gym QR Code Required
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-xs text-muted-foreground leading-relaxed">
              You haven&apos;t registered your gym&apos;s Entry QR code yet.
              Please scan or upload your gym&apos;s gate QR code in Profile
              &amp; Settings first to enable check-in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2 mt-4">
            <AlertDialogCancel className="w-full sm:w-auto text-xs">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setIsMissingQrAlertOpen(false);
                onNavigate("profile");
              }}
              className="w-full sm:w-auto text-xs font-semibold"
            >
              Configure in Settings
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
