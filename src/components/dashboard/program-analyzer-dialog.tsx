"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  Flame,
  Layers,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Program, ProgramWeek, Routine, IronForgeData, Workout } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ProgramAnalyzerDialogProps {
  program: Program | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: IronForgeData;
}

export function ProgramAnalyzerDialog({
  program,
  open,
  onOpenChange,
  data,
}: ProgramAnalyzerDialogProps) {
  const [activeTab, setActiveTab] = useState<"progression" | "muscles" | "timeline" | "adherence">("progression");

  const unit = data.profile?.unitSystem === "imperial" ? "lb" : "kg";

  // Comprehensive analytics calculation for the program
  const analytics = useMemo(() => {
    if (!program) return null;

    const routinesMap = new Map<string, Routine>();
    data.routines.forEach((r) => routinesMap.set(r.id, r));

    const exercisesMap = new Map<string, (typeof data.exercises)[0]>();
    data.exercises.forEach((ex) => exercisesMap.set(ex.id, ex));

    const categoriesMap = new Map<string, string>();
    data.categories.forEach((c) => categoriesMap.set(c.id, c.name));

    let totalPlannedWorkouts = 0;
    let totalPlannedSets = 0;
    let totalEstimatedVolume = 0;

    // Week by week metrics
    const weeklyData: Array<{
      weekNumber: number;
      weekLabel: string;
      name: string;
      routineName: string;
      routineId: string | null;
      plannedWorkouts: number;
      plannedSets: number;
      estimatedVolume: number;
      isDeload: boolean;
      focus: string;
      notes: string;
    }> = [];

    // Muscle group volume tally
    const muscleGroupVolume: Record<string, { sets: number; volume: number; exercisesCount: number }> = {};

    program.weeks.forEach((pw) => {
      const routine = pw.routineId ? routinesMap.get(pw.routineId) : null;
      const isDeload =
        pw.name?.toLowerCase().includes("deload") ||
        pw.focus?.toLowerCase().includes("deload") ||
        pw.notes?.toLowerCase().includes("deload") ||
        false;

      let weekWorkouts = 0;
      let weekSets = 0;
      let weekVolume = 0;

      if (routine) {
        // Count active scheduled days in the week
        if (routine.schedule) {
          Object.values(routine.schedule).forEach((dayId) => {
            if (dayId) weekWorkouts++;
          });
        } else {
          weekWorkouts = routine.days.length;
        }

        // If routine has schedule, tally exercises from scheduled days; otherwise from all days
        const targetDays = routine.schedule
          ? Object.values(routine.schedule)
              .filter(Boolean)
              .map((id) => routine.days.find((d) => d.id === id))
              .filter(Boolean)
          : routine.days;

        targetDays.forEach((day) => {
          if (!day) return;
          day.exercises.forEach((rEx) => {
            const exInfo = exercisesMap.get(rEx.exerciseId);
            const catName = exInfo
              ? categoriesMap.get(exInfo.categoryId) || "Other"
              : "Other";

            if (!muscleGroupVolume[catName]) {
              muscleGroupVolume[catName] = { sets: 0, volume: 0, exercisesCount: 0 };
            }

            const setsCount = rEx.sets?.length || 3;
            weekSets += setsCount;
            muscleGroupVolume[catName].sets += setsCount;
            muscleGroupVolume[catName].exercisesCount += 1;

            (rEx.sets || []).forEach((s) => {
              const weight = s.targetWeight || (s.targetPin ? s.targetPin * 10 : 30);
              const reps = s.targetReps || 10;
              const setVol = weight * reps;
              weekVolume += setVol;
              muscleGroupVolume[catName].volume += setVol;
            });
          });
        });
      }

      totalPlannedWorkouts += weekWorkouts;
      totalPlannedSets += weekSets;
      totalEstimatedVolume += weekVolume;

      weeklyData.push({
        weekNumber: pw.weekNumber,
        weekLabel: `W${pw.weekNumber}`,
        name: pw.name || `Week ${pw.weekNumber}`,
        routineName: routine ? routine.name : "Rest / Unassigned",
        routineId: pw.routineId,
        plannedWorkouts: weekWorkouts,
        plannedSets: weekSets,
        estimatedVolume: Math.round(weekVolume),
        isDeload,
        focus: pw.focus || (isDeload ? "Deload & Recovery" : "Progression"),
        notes: pw.notes || "",
      });
    });

    // Muscle radar/bar data
    const muscleChartData = Object.entries(muscleGroupVolume)
      .map(([muscle, stats]) => ({
        muscle,
        sets: stats.sets,
        volume: stats.volume,
        share: totalPlannedSets > 0 ? Math.round((stats.sets / totalPlannedSets) * 100) : 0,
      }))
      .sort((a, b) => b.sets - a.sets);

    // Calculate adherence if active and startDate exists
    const adherenceData: Array<{
      weekNumber: number;
      weekLabel: string;
      name: string;
      plannedWorkouts: number;
      completedWorkouts: number;
      completionRate: number;
      isCurrent: boolean;
      isPast: boolean;
      isFuture: boolean;
    }> = [];

    const activeStart = program.startDate ? new Date(program.startDate) : null;
    const today = new Date();

    weeklyData.forEach((w) => {
      let completedInWeek = 0;
      let isCurrent = false;
      let isPast = false;
      let isFuture = false;

      if (activeStart && program.isActive) {
        const weekStartDate = new Date(activeStart);
        weekStartDate.setDate(weekStartDate.getDate() + (w.weekNumber - 1) * 7);
        const weekEndDate = new Date(weekStartDate);
        weekEndDate.setDate(weekEndDate.getDate() + 6);
        weekEndDate.setHours(23, 59, 59, 999);

        const startStr = weekStartDate.toISOString().split("T")[0];
        const endStr = weekEndDate.toISOString().split("T")[0];

        // Completed workouts during this week's date range
        completedInWeek = data.workouts.filter((wk) => {
          if (!wk.completedAt && !(wk.checkInTime && wk.checkOutTime)) return false;
          return wk.date >= startStr && wk.date <= endStr;
        }).length;

        if (today >= weekStartDate && today <= weekEndDate) {
          isCurrent = true;
        } else if (today > weekEndDate) {
          isPast = true;
        } else {
          isFuture = true;
        }
      } else {
        isCurrent = (program.currentWeekNumber || 1) === w.weekNumber;
        isPast = (program.currentWeekNumber || 1) > w.weekNumber;
        isFuture = (program.currentWeekNumber || 1) < w.weekNumber;
      }

      const rate =
        w.plannedWorkouts > 0
          ? Math.min(100, Math.round((completedInWeek / w.plannedWorkouts) * 100))
          : 0;

      adherenceData.push({
        weekNumber: w.weekNumber,
        weekLabel: w.weekLabel,
        name: w.name,
        plannedWorkouts: w.plannedWorkouts,
        completedWorkouts: completedInWeek,
        completionRate: rate,
        isCurrent,
        isPast,
        isFuture,
      });
    });

    const avgWorkoutsPerWeek = (totalPlannedWorkouts / (program.durationWeeks || 1)).toFixed(1);
    const avgSetsPerWeek = Math.round(totalPlannedSets / (program.durationWeeks || 1));
    const deloadCount = weeklyData.filter((w) => w.isDeload).length;

    return {
      totalPlannedWorkouts,
      totalPlannedSets,
      totalEstimatedVolume,
      avgWorkoutsPerWeek,
      avgSetsPerWeek,
      deloadCount,
      weeklyData,
      muscleChartData,
      adherenceData,
    };
  }, [program, data.routines, data.exercises, data.categories, data.workouts]);

  if (!program || !analytics) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl bg-card border shadow-xl">
        {/* Header */}
        <DialogHeader className="p-4 sm:p-6 border-b bg-muted/15 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <BarChart3 className="size-5 text-primary" />
                  {program.name}
                </DialogTitle>
                <Badge variant="outline" className="text-xs font-semibold">
                  {program.durationWeeks} Weeks
                </Badge>
                {program.focus && (
                  <Badge variant="secondary" className="text-xs font-medium">
                    {program.focus}
                  </Badge>
                )}
                {program.isActive && (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold gap-1">
                    <CheckCircle2 className="size-3" />
                    Active Program
                  </Badge>
                )}
              </div>
              <DialogDescription className="text-xs text-muted-foreground line-clamp-2">
                {program.description || "Periodized training program volume and progression analysis."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="rounded-xl border bg-muted/20 p-3.5 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Dumbbell className="size-3.5 text-primary" /> Total Workouts
              </span>
              <div className="text-xl sm:text-2xl font-bold text-foreground">
                {analytics.totalPlannedWorkouts}
              </div>
              <span className="text-[10px] text-muted-foreground">
                ~{analytics.avgWorkoutsPerWeek} sessions / week
              </span>
            </Card>

            <Card className="rounded-xl border bg-muted/20 p-3.5 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="size-3.5 text-emerald-500" /> Planned Sets
              </span>
              <div className="text-xl sm:text-2xl font-bold text-foreground">
                {analytics.totalPlannedSets}
              </div>
              <span className="text-[10px] text-muted-foreground">
                ~{analytics.avgSetsPerWeek} sets / week
              </span>
            </Card>

            <Card className="rounded-xl border bg-muted/20 p-3.5 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="size-3.5 text-blue-500" /> Est. Volume
              </span>
              <div className="text-xl sm:text-2xl font-bold text-foreground truncate">
                {analytics.totalEstimatedVolume.toLocaleString()}
              </div>
              <span className="text-[10px] text-muted-foreground">
                {unit} total planned tonnage
              </span>
            </Card>

            <Card className="rounded-xl border bg-muted/20 p-3.5 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-amber-500" /> Deload Cycles
              </span>
              <div className="text-xl sm:text-2xl font-bold text-foreground">
                {analytics.deloadCount}
              </div>
              <span className="text-[10px] text-muted-foreground">
                {analytics.deloadCount > 0 ? "Strategic recovery programmed" : "Continuous progression"}
              </span>
            </Card>
          </div>

          {/* Analysis View Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(v) =>
              setActiveTab(v as "progression" | "muscles" | "timeline" | "adherence")
            }
            className="w-full space-y-4"
          >
            <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto w-full p-1 gap-1.5 bg-muted/40 rounded-xl">
              <TabsTrigger
                value="progression"
                className="text-xs font-medium gap-1.5 px-3 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground justify-center"
              >
                <TrendingUp className="size-3.5 text-primary" />
                <span>Volume Progression</span>
              </TabsTrigger>
              <TabsTrigger
                value="muscles"
                className="text-xs font-medium gap-1.5 px-3 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground justify-center"
              >
                <Layers className="size-3.5 text-emerald-500" />
                <span>Muscle Distribution</span>
              </TabsTrigger>
              <TabsTrigger
                value="timeline"
                className="text-xs font-medium gap-1.5 px-3 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground justify-center"
              >
                <Calendar className="size-3.5 text-blue-500" />
                <span>Week Breakdown</span>
              </TabsTrigger>
              <TabsTrigger
                value="adherence"
                className="text-xs font-medium gap-1.5 px-3 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground justify-center"
              >
                <CheckCircle2 className="size-3.5 text-purple-500" />
                <span>Adherence & Logs</span>
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: VOLUME PROGRESSION CHART */}
            <TabsContent value="progression" className="space-y-4">
              <Card className="rounded-xl border bg-card p-4 sm:p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <h4 className="text-sm font-bold text-foreground">
                      Weekly Planned Volume & Sets Progression
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Tracking training density, intensity jumps, and scheduled deload valleys
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <span className="size-2.5 rounded-full bg-primary inline-block" /> Planned Sets
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="size-2.5 rounded-full bg-blue-500 inline-block" /> Volume Load ({unit})
                    </span>
                  </div>
                </div>

                <div className="h-64 sm:h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.weeklyData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                      <XAxis
                        dataKey="weekLabel"
                        tick={{ fontSize: 11 }}
                        stroke="currentColor"
                        opacity={0.6}
                      />
                      <YAxis
                        yAxisId="sets"
                        orientation="left"
                        tick={{ fontSize: 11 }}
                        stroke="currentColor"
                        opacity={0.6}
                      />
                      <YAxis
                        yAxisId="vol"
                        orientation="right"
                        tick={{ fontSize: 11 }}
                        stroke="currentColor"
                        opacity={0.6}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          borderRadius: "0.75rem",
                          fontSize: "12px",
                        }}
                        formatter={(val: any, name: any) => [
                          name === "estimatedVolume"
                            ? `${Number(val).toLocaleString()} ${unit}`
                            : `${val} sets`,
                          name === "estimatedVolume" ? "Volume Load" : "Total Sets",
                        ]}
                        labelFormatter={(label, payload) => {
                          const item = payload?.[0]?.payload;
                          return `${item?.name || label} (${item?.routineName || "Unassigned"})`;
                        }}
                      />
                      <Bar
                        yAxisId="sets"
                        dataKey="plannedSets"
                        name="plannedSets"
                        fill="var(--primary)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                      >
                        {analytics.weeklyData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.isDeload ? "#10b981" : "var(--primary)"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 pt-3 border-t grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <span>Green bars indicate programmed Deload & Recovery weeks.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-primary" />
                    <span>Orange bars indicate Progressive Overload & Peak weeks.</span>
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* TAB 2: MUSCLE DISTRIBUTION CHART */}
            <TabsContent value="muscles" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Muscle Bar Breakdown */}
                <Card className="lg:col-span-7 rounded-xl border bg-card p-4 sm:p-5 shadow-xs">
                  <h4 className="text-sm font-bold text-foreground mb-1">
                    Muscle Group Volume Allocation
                  </h4>
                  <p className="text-xs text-muted-foreground mb-4">
                    Total planned sets targeted per muscle group across all {program.durationWeeks} weeks
                  </p>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.muscleChartData}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11 }} stroke="currentColor" opacity={0.6} />
                        <YAxis
                          type="category"
                          dataKey="muscle"
                          tick={{ fontSize: 11 }}
                          stroke="currentColor"
                          opacity={0.8}
                          width={80}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            borderColor: "var(--border)",
                            borderRadius: "0.75rem",
                            fontSize: "12px",
                          }}
                          formatter={(val: any) => [`${val} sets`, "Planned Volume"]}
                        />
                        <Bar dataKey="sets" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                {/* Muscle Share List */}
                <Card className="lg:col-span-5 rounded-xl border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-foreground mb-1">
                      Volume Balance Matrix
                    </h4>
                    <p className="text-xs text-muted-foreground mb-3">
                      Percentage distribution of total workload
                    </p>

                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      {analytics.muscleChartData.map((item, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground flex items-center gap-1.5">
                              <span className="size-2 rounded-full bg-primary" />
                              {item.muscle}
                            </span>
                            <span className="font-mono text-muted-foreground">
                              {item.sets} sets ({item.share}%)
                            </span>
                          </div>
                          <div className="w-full bg-muted/40 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-primary h-full rounded-full transition-all"
                              style={{ width: `${item.share}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t text-[11px] text-muted-foreground">
                    💡 A balanced program distributes proportional volume between upper push/pull and lower anterior/posterior chains.
                  </div>
                </Card>
              </div>
            </TabsContent>

            {/* TAB 3: WEEK BREAKDOWN TIMELINE */}
            <TabsContent value="timeline" className="space-y-3">
              <div className="space-y-2.5">
                {analytics.weeklyData.map((w) => (
                  <div
                    key={w.weekNumber}
                    className={`rounded-xl border p-3.5 sm:p-4 transition-all ${
                      w.isDeload
                        ? "bg-emerald-500/5 border-emerald-500/30"
                        : "bg-muted/20 border-border"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                            Week {w.weekNumber}
                          </span>
                          <h5 className="text-sm font-bold text-foreground">
                            {w.name}
                          </h5>
                          {w.isDeload && (
                            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 font-semibold">
                              ✓ Deload Week
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Routine: <span className="font-semibold text-foreground">{w.routineName}</span>
                          {w.focus && ` · Focus: ${w.focus}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground self-start sm:self-center shrink-0">
                        <span>{w.plannedWorkouts} workouts</span>
                        <span>·</span>
                        <span>{w.plannedSets} sets</span>
                        {w.estimatedVolume > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-foreground font-semibold">
                              {w.estimatedVolume.toLocaleString()} {unit}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {w.notes && (
                      <p className="text-xs text-muted-foreground italic mt-2 pt-2 border-t border-border/50">
                        &quot;{w.notes}&quot;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* TAB 4: ADHERENCE & LOGS */}
            <TabsContent value="adherence" className="space-y-4">
              <Card className="rounded-xl border bg-card p-4 sm:p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <h4 className="text-sm font-bold text-foreground">
                      Program Workout Adherence
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Comparing scheduled workouts against your logged sessions in the gym
                    </p>
                  </div>
                  {program.isActive && (
                    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs py-0 font-bold self-start sm:self-center">
                      Live Active Program
                    </Badge>
                  )}
                </div>

                <div className="space-y-2.5">
                  {analytics.adherenceData.map((adh) => (
                    <div
                      key={adh.weekNumber}
                      className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                        adh.isCurrent
                          ? "bg-primary/5 border-primary/40 ring-1 ring-primary/20"
                          : "bg-muted/10 border-border"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">
                            Week {adh.weekNumber}: {adh.name}
                          </span>
                          {adh.isCurrent && (
                            <Badge className="bg-primary text-primary-foreground text-[10px] py-0 font-semibold">
                              Current Week
                            </Badge>
                          )}
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {adh.completedWorkouts} of {adh.plannedWorkouts} planned sessions logged
                        </span>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-center">
                        <div className="w-28 bg-muted/40 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              adh.completionRate >= 100
                                ? "bg-emerald-500"
                                : adh.completionRate > 0
                                  ? "bg-primary"
                                  : "bg-muted"
                            }`}
                            style={{ width: `${adh.completionRate}%` }}
                          />
                        </div>
                        <span className="font-mono font-bold text-foreground w-12 text-right">
                          {adh.completionRate}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t bg-muted/10 shrink-0 flex items-center justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs"
          >
            Close Analyzer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
