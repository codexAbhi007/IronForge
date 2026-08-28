"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  Download,
  Dumbbell,
  Edit2,
  Flame,
  Footprints,
  Layers,
  LineChart as LineChartIcon,
  MapPin,
  Percent,
  Plus,
  Scale,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useIronForge } from "@/hooks/use-iron-forge";
import { deriveFullBodyMetrics, getBmiCategory } from "@/lib/body-metrics-math";
import { exportFitnessReportToPdf } from "@/lib/report-pdf-generator";
import { round } from "@/lib/utils";
import type { BodyMetricEntry, DailyStepEntry } from "@/lib/types";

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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BodyMetricDialog } from "./body-metric-dialog";
import { StepLogDialog } from "./step-log-dialog";

type TimeRangeFilter = "1W" | "1M" | "3M" | "6M" | "1Y" | "ALL";

function isDateInRange(dateStr: string, range: TimeRangeFilter): boolean {
  if (range === "ALL") return true;
  const itemDate = new Date(dateStr);
  const now = new Date();
  const diffDays = (now.getTime() - itemDate.getTime()) / (1000 * 3600 * 24);

  if (range === "1W") return diffDays <= 7;
  if (range === "1M") return diffDays <= 30;
  if (range === "3M") return diffDays <= 90;
  if (range === "6M") return diffDays <= 180;
  if (range === "1Y") return diffDays <= 365;
  return true;
}

export function AnalysisView() {
  const { data, replaceData } = useIronForge();
  const profile = data.profile;

  const [activeTab, setActiveTab] = useState<
    "composition" | "volume" | "muscle" | "exercise" | "steps" | "history"
  >("composition");
  const [isMetricDialogOpen, setIsMetricDialogOpen] = useState(false);
  const [entryToEdit, setEntryToEdit] = useState<BodyMetricEntry | null>(null);

  // Steps logger state
  const [isStepDialogOpen, setIsStepDialogOpen] = useState(false);
  const [stepEntryToEdit, setStepEntryToEdit] = useState<DailyStepEntry | null>(
    null,
  );

  // Time Range Filters for each chart tab
  const [compositionRange, setCompositionRange] =
    useState<TimeRangeFilter>("ALL");
  const [volumeRange, setVolumeRange] = useState<TimeRangeFilter>("ALL");
  const [muscleRange, setMuscleRange] = useState<TimeRangeFilter>("ALL");
  const [exerciseRange, setExerciseRange] = useState<TimeRangeFilter>("ALL");
  const [stepsRange, setStepsRange] = useState<TimeRangeFilter>("ALL");

  // Exercise Search & Selector State
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    data.exercises[0]?.id || "",
  );
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState("");
  const [exerciseCategoryFilter, setExerciseCategoryFilter] = useState("all");

  // Body Metrics list (sorted newest first)
  const bodyMetrics = useMemo(() => {
    const list = [...(data.bodyMetrics || [])];
    list.sort((a, b) => b.date.localeCompare(a.date));
    return list;
  }, [data.bodyMetrics]);

  // Step Logs list (sorted newest first)
  const stepLogs = useMemo(() => {
    const list = [...(data.stepLogs || [])];
    list.sort((a, b) => b.date.localeCompare(a.date));
    return list;
  }, [data.stepLogs]);

  // Current / Latest metric with 100% profile weight sync
  const currentMetric = useMemo(() => {
    if (bodyMetrics.length > 0) return bodyMetrics[0];

    // Fallback derivation from profile if no entries logged yet
    if (profile?.weight && profile.weight > 0) {
      const derived = deriveFullBodyMetrics({
        weight: profile.weight,
        height: profile.height,
        age: profile.age,
        gender: profile.gender,
        bodyFatPercentage: profile.bodyFatPercentage,
      });
      return {
        id: "derived_current",
        date: new Date().toISOString().slice(0, 10),
        ...derived,
      };
    }

    return null;
  }, [bodyMetrics, profile]);

  // Previous metric (for delta calculation)
  const previousMetric = bodyMetrics.length > 1 ? bodyMetrics[1] : null;

  // Delete Metric Entry
  const handleDeleteMetric = (id: string) => {
    const updated = (data.bodyMetrics || []).filter((m) => m.id !== id);
    const newLatest = updated[0];
    const updatedProfile = {
      ...(data.profile || {
        firstName: "Athlete",
        unitSystem: "metric" as const,
        weekStartsOn: "monday" as const,
        gender: "prefer_not_to_say" as const,
        goals: [],
        weight: newLatest?.weight || null,
        height: newLatest?.height || null,
        goalWeight: null,
        dailySteps: null,
        age: null,
      }),
      weight: newLatest?.weight || null,
    };

    replaceData({
      ...data,
      profile: updatedProfile,
      bodyMetrics: updated,
    });
  };

  // Delete Step Log Entry
  const handleDeleteStepLog = (id: string) => {
    const updated = (data.stepLogs || []).filter((s) => s.id !== id);
    replaceData({
      ...data,
      stepLogs: updated,
    });
  };

  // 1. Body Composition Progression Chart Data (Filtered & Chronological)
  const compositionChartData = useMemo(() => {
    const chronological = [...bodyMetrics]
      .reverse()
      .filter((m) => isDateInRange(m.date, compositionRange));

    if (chronological.length === 0 && currentMetric) {
      return [
        {
          date: currentMetric.date,
          weight: currentMetric.weight,
          leanMass: currentMetric.weightWithoutFat,
          fatMass: currentMetric.fatMass,
          bodyFat: currentMetric.bodyFatPercentage,
          muscleRate: currentMetric.muscleRate,
          waterWeight: currentMetric.waterWeight,
          bmi: currentMetric.bmi,
          bodyScore: currentMetric.bodyScore,
        },
      ];
    }

    return chronological.map((m) => ({
      date: m.date,
      weight: m.weight,
      leanMass: m.weightWithoutFat || Math.round(m.weight * 0.8 * 10) / 10,
      fatMass: m.fatMass || Math.round(m.weight * 0.2 * 10) / 10,
      bodyFat: m.bodyFatPercentage || 15,
      muscleRate: m.muscleRate || 75,
      waterWeight: m.waterWeight || Math.round(m.weight * 0.55 * 10) / 10,
      bmi: m.bmi || 22,
      bodyScore: m.bodyScore || 80,
    }));
  }, [bodyMetrics, currentMetric, compositionRange]);

  // 2. Workout Volume Load / Tonnage Data (Filtered)
  const workoutVolumeData = useMemo(() => {
    const sortedWorkouts = [...(data.workouts || [])]
      .filter((w) => isDateInRange(w.date, volumeRange))
      .sort((a, b) => a.date.localeCompare(b.date));

    return sortedWorkouts.map((w) => {
      let tonnage = 0;
      let totalReps = 0;
      const exList = w.exercises || [];
      exList.forEach((ex) => {
        (ex.sets || []).forEach((s) => {
          if (s.completed && s.weight && s.reps) {
            tonnage += s.weight * s.reps;
            totalReps += s.reps;
          }
        });
      });

      return {
        date: w.date.slice(5), // MM-DD
        name: w.name,
        tonnage: Math.round(tonnage),
        totalReps,
        exercises: exList.length,
      };
    });
  }, [data.workouts, volumeRange]);

  // 3. Muscle Group & Category Volume Radar Data
  const muscleDistributionData = useMemo(() => {
    const categoryVolumeMap = new Map<
      string,
      { sets: number; tonnage: number }
    >();
    const filteredWorkouts = data.workouts.filter((w) =>
      isDateInRange(w.date, muscleRange),
    );

    filteredWorkouts.forEach((w) => {
      (w.exercises || []).forEach((wEx) => {
        const exDetail = data.exercises.find((e) => e.id === wEx.exerciseId);
        const catId = exDetail?.categoryId || "other";
        const cat = data.categories.find((c) => c.id === catId);
        const catName = cat?.name || "General";

        let setsCount = 0;
        let tonnageCount = 0;
        (wEx.sets || []).forEach((s) => {
          if (s.completed) {
            setsCount++;
            if (s.weight && s.reps) {
              tonnageCount += s.weight * s.reps;
            }
          }
        });

        if (setsCount > 0) {
          const prev = categoryVolumeMap.get(catName) || {
            sets: 0,
            tonnage: 0,
          };
          categoryVolumeMap.set(catName, {
            sets: prev.sets + setsCount,
            tonnage: prev.tonnage + tonnageCount,
          });
        }
      });
    });

    return Array.from(categoryVolumeMap.entries()).map(([name, stat]) => ({
      category: name,
      sets: stat.sets,
      tonnage: Math.round(stat.tonnage),
    }));
  }, [data.workouts, data.exercises, data.categories, muscleRange]);

  // 4. Exercise Progression Chart Data
  const exerciseProgressionData = useMemo(() => {
    if (!selectedExerciseId) return [];

    const points: {
      date: string;
      maxWeight: number;
      totalVolume: number;
      bestReps: number;
    }[] = [];

    const sortedWorkouts = [...(data.workouts || [])]
      .filter((w) => isDateInRange(w.date, exerciseRange))
      .sort((a, b) => a.date.localeCompare(b.date));

    sortedWorkouts.forEach((w) => {
      const match = (w.exercises || []).find(
        (e) => e.exerciseId === selectedExerciseId,
      );
      if (match) {
        let maxW = 0;
        let volume = 0;
        let bestR = 0;

        match.sets.forEach((s) => {
          if (s.completed && s.weight) {
            if (s.weight > maxW) {
              maxW = s.weight;
              bestR = s.reps || 0;
            }
            volume += (s.weight || 0) * (s.reps || 0);
          }
        });

        if (maxW > 0 || volume > 0) {
          points.push({
            date: w.date.slice(5),
            maxWeight: maxW,
            bestReps: bestR,
            totalVolume: Math.round(volume),
          });
        }
      }
    });

    return points;
  }, [data.workouts, selectedExerciseId, exerciseRange]);

  // 5. Daily Steps Chart & Aggregates Data
  const filteredStepLogs = useMemo(() => {
    return stepLogs.filter((s) => isDateInRange(s.date, stepsRange));
  }, [stepLogs, stepsRange]);

  const stepsChartData = useMemo(() => {
    return [...filteredStepLogs].reverse().map((s) => ({
      date: s.date.slice(5),
      fullDate: s.date,
      steps: s.steps,
      distanceKm: s.distanceKm || Math.round(s.steps * 0.00078 * 100) / 100,
      calories: s.caloriesBurned || Math.round(s.steps * 0.04),
      goal: profile?.dailySteps || 10000,
    }));
  }, [filteredStepLogs, profile?.dailySteps]);

  const stepStats = useMemo(() => {
    if (filteredStepLogs.length === 0) {
      return { totalSteps: 0, avgSteps: 0, totalDistKm: 0, totalCals: 0 };
    }
    const totalSteps = filteredStepLogs.reduce((acc, s) => acc + s.steps, 0);
    const avgSteps = Math.round(totalSteps / filteredStepLogs.length);
    const totalDistKm = Math.round(totalSteps * 0.00078 * 10) / 10;
    const totalCals = Math.round(totalSteps * 0.04);
    return { totalSteps, avgSteps, totalDistKm, totalCals };
  }, [filteredStepLogs]);

  // Filtered exercises for the Searchable Exercise Picker
  const filteredExercisesForPicker = useMemo(() => {
    const q = exerciseSearchQuery.trim().toLowerCase();
    return data.exercises.filter((ex) => {
      const matchQuery = !q || ex.name.toLowerCase().includes(q);
      const matchCat =
        exerciseCategoryFilter === "all" ||
        ex.categoryId === exerciseCategoryFilter;
      return matchQuery && matchCat;
    });
  }, [data.exercises, exerciseSearchQuery, exerciseCategoryFilter]);

  const selectedExerciseObject = useMemo(() => {
    return (
      data.exercises.find((e) => e.id === selectedExerciseId) ||
      data.exercises[0]
    );
  }, [data.exercises, selectedExerciseId]);

  const bmiCat = currentMetric?.bmi ? getBmiCategory(currentMetric.bmi) : null;

  const renderTimeFilterButtons = (
    currentFilter: TimeRangeFilter,
    setFilter: (f: TimeRangeFilter) => void,
  ) => {
    const filters: TimeRangeFilter[] = ["1W", "1M", "3M", "6M", "1Y", "ALL"];
    return (
      <div className="flex items-center rounded-lg border bg-muted/20 p-0.5">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${
              currentFilter === f
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <LineChartIcon className="size-6 text-primary" />
            Statistics & Deep Body Analytics
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Complete physiological analysis, body composition metrics, tonnage
            load, daily steps, and strength curves.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEntryToEdit(null);
              setIsMetricDialogOpen(true);
            }}
            className="gap-1.5 text-xs font-medium"
          >
            <Plus className="size-3.5" />
            Log Body Metrics
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportFitnessReportToPdf(data, currentMetric)}
            className="gap-1.5 text-xs font-medium"
          >
            <Download className="size-3.5 text-primary" />
            Export PDF Report
          </Button>
        </div>
      </div>

      {/* Hero Body Composition Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Metric 1: Body Weight */}
        <Card className="rounded-xl border bg-card p-3 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">Weight</span>
            <Scale className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-black font-mono text-foreground">
            {currentMetric?.weight
              ? `${round(currentMetric.weight, 1)} kg`
              : "—"}
          </div>
          {previousMetric && currentMetric && (
            <span
              className={`text-[10px] font-medium flex items-center gap-0.5 ${
                currentMetric.weight <= previousMetric.weight
                  ? "text-emerald-500"
                  : "text-amber-500"
              }`}
            >
              {currentMetric.weight <= previousMetric.weight ? (
                <TrendingDown className="size-2.5" />
              ) : (
                <TrendingUp className="size-2.5" />
              )}
              {Math.abs(round(currentMetric.weight - previousMetric.weight, 1))}{" "}
              kg vs last
            </span>
          )}
        </Card>

        {/* Metric 2: Body Fat % */}
        <Card className="rounded-xl border bg-card p-3 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">Body Fat</span>
            <Percent className="size-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black font-mono text-amber-500">
            {currentMetric?.bodyFatPercentage
              ? `${currentMetric.bodyFatPercentage}%`
              : "—"}
          </div>
          <span className="text-[10px] text-muted-foreground block truncate">
            Fat: {currentMetric?.fatMass || "—"} kg
          </span>
        </Card>

        {/* Metric 3: Lean Mass */}
        <Card className="rounded-xl border bg-card p-3 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">Lean Mass</span>
            <Zap className="size-3.5 text-blue-500" />
          </div>
          <div className="text-xl font-black font-mono text-blue-500">
            {currentMetric?.weightWithoutFat
              ? `${currentMetric.weightWithoutFat} kg`
              : "—"}
          </div>
          <span className="text-[10px] text-muted-foreground block truncate">
            Without Fat
          </span>
        </Card>

        {/* Metric 4: Muscle Rate */}
        <Card className="rounded-xl border bg-card p-3 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">Muscle Rate</span>
            <Dumbbell className="size-3.5 text-indigo-500" />
          </div>
          <div className="text-xl font-black font-mono text-indigo-500">
            {currentMetric?.muscleRate ? `${currentMetric.muscleRate}%` : "—"}
          </div>
          <span className="text-[10px] text-muted-foreground block truncate">
            Skeletal: {currentMetric?.skeletalMuscleMass || "—"} kg
          </span>
        </Card>

        {/* Metric 5: BMI */}
        <Card className="rounded-xl border bg-card p-3 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">BMI</span>
            <Target className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-black font-mono text-foreground">
            {currentMetric?.bmi || "—"}
          </div>
          {bmiCat && (
            <Badge
              className={`text-[9px] py-0 px-1 font-semibold ${bmiCat.badgeClass}`}
            >
              {bmiCat.label}
            </Badge>
          )}
        </Card>

        {/* Metric 6: Body Score */}
        <Card className="rounded-xl border border-primary/40 bg-primary/5 p-3 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-primary font-bold">
            <span>Body Score</span>
            <Sparkles className="size-3.5" />
          </div>
          <div className="text-xl font-black font-mono text-primary">
            {currentMetric?.bodyScore
              ? `${currentMetric.bodyScore} / 100`
              : "85 / 100"}
          </div>
          <span className="text-[10px] text-muted-foreground block truncate">
            BMR: {currentMetric?.bmr || 1750} kcal
          </span>
        </Card>
      </div>

      {/* Main Analytics Navigation Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(
            v as
              | "composition"
              | "volume"
              | "muscle"
              | "exercise"
              | "steps"
              | "history",
          )
        }
        className="w-full space-y-4"
      >
        <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto w-full p-1.5 gap-1.5 bg-muted/40 rounded-xl">
          <TabsTrigger
            value="composition"
            className="text-xs font-medium gap-1.5 px-2 py-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Scale className="size-3.5 shrink-0 text-emerald-500" />
            <span className="truncate">Composition</span>
          </TabsTrigger>
          <TabsTrigger
            value="volume"
            className="text-xs font-medium gap-1.5 px-2 py-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <BarChart3 className="size-3.5 shrink-0 text-blue-500" />
            <span className="truncate">Volume</span>
          </TabsTrigger>
          <TabsTrigger
            value="muscle"
            className="text-xs font-medium gap-1.5 px-2 py-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Layers className="size-3.5 shrink-0 text-purple-500" />
            <span className="truncate">Muscles</span>
          </TabsTrigger>
          <TabsTrigger
            value="exercise"
            className="text-xs font-medium gap-1.5 px-2 py-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Dumbbell className="size-3.5 shrink-0 text-amber-500" />
            <span className="truncate">Curves</span>
          </TabsTrigger>
          <TabsTrigger
            value="steps"
            className="text-xs font-medium gap-1.5 px-2 py-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Footprints className="size-3.5 shrink-0 text-teal-500" />
            <span className="truncate">Steps</span>
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="text-xs font-medium gap-1.5 px-2 py-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Calendar className="size-3.5 shrink-0 text-rose-500" />
            <span className="truncate">Body Logs</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: BODY COMPOSITION & HEALTH TRENDS */}
        <TabsContent value="composition" className="space-y-6 pt-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              Filter Composition Range:
            </span>
            {renderTimeFilterButtons(compositionRange, setCompositionRange)}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Weight, Lean Mass, and Fat Mass */}
            <Card className="rounded-xl border bg-card shadow-xs">
              <CardHeader className="border-b pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Scale className="size-4 text-primary" />
                  Body Mass Breakdown (Weight vs Lean Mass vs Fat Mass)
                </CardTitle>
                <CardDescription className="text-xs">
                  Track functional muscle gain vs body fat reduction over time.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={compositionChartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} unit="kg" />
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
                      <Area
                        type="monotone"
                        dataKey="weight"
                        name="Total Weight (kg)"
                        stroke="#f97316"
                        fill="#f97316"
                        fillOpacity={0.15}
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="leanMass"
                        name="Lean Mass (kg)"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.25}
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="fatMass"
                        name="Fat Mass (kg)"
                        stroke="#ef4444"
                        fill="#ef4444"
                        fillOpacity={0.2}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Chart 2: Body Fat % vs Muscle Rate % */}
            <Card className="rounded-xl border bg-card shadow-xs">
              <CardHeader className="border-b pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Percent className="size-4 text-amber-500" />
                  Body Fat % vs Muscle Rate % Progression
                </CardTitle>
                <CardDescription className="text-xs">
                  Proportional body recomposition metrics.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={compositionChartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} unit="%" />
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
                      <Line
                        type="monotone"
                        dataKey="muscleRate"
                        name="Muscle Rate (%)"
                        stroke="#6366f1"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="bodyFat"
                        name="Body Fat (%)"
                        stroke="#f59e0b"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Extended Physiological Metrics Summary Card */}
          <Card className="rounded-xl border bg-card p-4 sm:p-5 shadow-xs">
            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              Complete Physiological Breakdown Reference
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 rounded-lg border bg-muted/15 space-y-1">
                <span className="text-muted-foreground block font-medium">
                  Body Water
                </span>
                <span className="text-base font-bold text-foreground">
                  {currentMetric?.bodyWater || 55}% (
                  {currentMetric?.waterWeight || 41} kg)
                </span>
                <p className="text-[10px] text-muted-foreground">
                  Optimal hydration index
                </p>
              </div>

              <div className="p-3 rounded-lg border bg-muted/15 space-y-1">
                <span className="text-muted-foreground block font-medium">
                  Bone Mass
                </span>
                <span className="text-base font-bold text-foreground">
                  {currentMetric?.boneMass || 3.1} kg
                </span>
                <p className="text-[10px] text-muted-foreground">
                  Mineral bone estimate
                </p>
              </div>

              <div className="p-3 rounded-lg border bg-muted/15 space-y-1">
                <span className="text-muted-foreground block font-medium">
                  Subcutaneous Fat
                </span>
                <span className="text-base font-bold text-amber-500">
                  {currentMetric?.subcutaneousFat || 12}%
                </span>
                <p className="text-[10px] text-muted-foreground">
                  Under-skin fat storage
                </p>
              </div>

              <div className="p-3 rounded-lg border bg-muted/15 space-y-1">
                <span className="text-muted-foreground block font-medium">
                  Visceral Fat
                </span>
                <span className="text-base font-bold text-orange-500">
                  Level {currentMetric?.visceralFat || 4}
                </span>
                <p className="text-[10px] text-muted-foreground">
                  Healthy range: 1 to 9
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 2: WORKOUT VOLUME & TONNAGE */}
        <TabsContent value="volume" className="space-y-6 pt-2">
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <BarChart3 className="size-4 text-primary" />
                  Workout Volume Load (Tonnage Lifted in kg per Session)
                </CardTitle>
                <CardDescription className="text-xs">
                  Total weight volume calculated as sum of (weight &times; reps)
                  across all completed sets.
                </CardDescription>
              </div>

              {renderTimeFilterButtons(volumeRange, setVolumeRange)}
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              {workoutVolumeData.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No workout volume data logged in this range. Complete workouts
                  to see tonnage volume charts.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={workoutVolumeData}
                      margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} unit="kg" />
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
                        dataKey="tonnage"
                        name="Volume Load (kg)"
                        fill="#f97316"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: MUSCLE GROUP BREAKDOWN */}
        <TabsContent value="muscle" className="space-y-6 pt-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              Filter Muscle Range:
            </span>
            {renderTimeFilterButtons(muscleRange, setMuscleRange)}
          </div>

          {muscleDistributionData.length === 0 ? (
            <Card className="rounded-xl border bg-card p-12 text-center shadow-xs space-y-3">
              <Layers className="size-9 mx-auto text-muted-foreground/30" />
              <h4 className="text-sm font-bold text-foreground">
                No Muscle Group Volume Logged Yet
              </h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Log completed workouts with exercises and sets to see your
                visual radar balance and volume distribution across body parts.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Radar Chart */}
              <Card className="rounded-xl border bg-card shadow-xs">
                <CardHeader className="border-b pb-3">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Layers className="size-4 text-primary" />
                    Muscle Group Volume Radar
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Relative training balance across body parts.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 flex items-center justify-center">
                  <div className="h-72 w-full max-w-md">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart
                        cx="50%"
                        cy="50%"
                        outerRadius="75%"
                        data={muscleDistributionData}
                      >
                        <PolarGrid opacity={0.2} />
                        <PolarAngleAxis
                          dataKey="category"
                          tick={{ fontSize: 11 }}
                        />
                        <PolarRadiusAxis
                          angle={30}
                          domain={[0, "auto"]}
                          tick={{ fontSize: 9 }}
                        />
                        <Radar
                          name="Completed Sets"
                          dataKey="sets"
                          stroke="#f97316"
                          fill="#f97316"
                          fillOpacity={0.4}
                        />
                        <Legend wrapperStyle={{ fontSize: "11px" }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Bar Breakdown */}
              <Card className="rounded-xl border bg-card shadow-xs">
                <CardHeader className="border-b pb-3">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Dumbbell className="size-4 text-primary" />
                    Volume by Muscle Group
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Total weight volume lifted per muscle category.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={muscleDistributionData}
                        layout="vertical"
                        margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                        <XAxis
                          type="number"
                          tick={{ fontSize: 11 }}
                          unit="kg"
                        />
                        <YAxis
                          dataKey="category"
                          type="category"
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="tonnage"
                          name="Total Volume (kg)"
                          fill="#3b82f6"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* TAB 4: INDIVIDUAL EXERCISE PROGRESSION WITH SEARCHABLE SELECTOR */}
        <TabsContent value="exercise" className="space-y-6 pt-2">
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <TrendingUp className="size-4 text-primary" />
                    Exercise Strength & Weight Curve
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Track max weight lifted and volume progression for any
                    specific movement.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {renderTimeFilterButtons(exerciseRange, setExerciseRange)}

                  {/* Searchable Exercise Combobox Popover */}
                  <Popover
                    open={exercisePickerOpen}
                    onOpenChange={setExercisePickerOpen}
                  >
                    <PopoverTrigger className="flex items-center justify-between gap-2 px-3 py-1.5 h-8 text-xs font-semibold rounded-md border bg-background hover:bg-muted/40 transition-colors w-64 text-left shadow-2xs cursor-pointer">
                      <span className="truncate text-foreground">
                        {selectedExerciseObject?.name || "Select exercise..."}
                      </span>
                      <ChevronDown className="size-3 text-muted-foreground shrink-0 opacity-70" />
                    </PopoverTrigger>

                    <PopoverContent className="w-80 p-0 shadow-lg" align="end">
                      <div className="p-2 border-b bg-muted/20 space-y-2">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                          <Input
                            placeholder="Search exercise..."
                            value={exerciseSearchQuery}
                            onChange={(e) =>
                              setExerciseSearchQuery(e.target.value)
                            }
                            className="h-8 pl-8 text-xs bg-background"
                            autoFocus
                          />
                        </div>

                        <div className="flex items-center gap-1 overflow-x-auto pb-1">
                          <button
                            type="button"
                            onClick={() => setExerciseCategoryFilter("all")}
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded shrink-0 ${
                              exerciseCategoryFilter === "all"
                                ? "bg-primary text-primary-foreground"
                                : "bg-background text-muted-foreground border"
                            }`}
                          >
                            All
                          </button>
                          {data.categories.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setExerciseCategoryFilter(c.id)}
                              className={`px-2 py-0.5 text-[10px] font-semibold rounded shrink-0 ${
                                exerciseCategoryFilter === c.id
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-background text-muted-foreground border"
                              }`}
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="max-h-60 overflow-y-auto p-1 divide-y divide-border/40">
                        {filteredExercisesForPicker.length === 0 ? (
                          <div className="p-4 text-center text-xs text-muted-foreground">
                            No matching exercises found.
                          </div>
                        ) : (
                          filteredExercisesForPicker.map((ex) => {
                            const isSelected = ex.id === selectedExerciseId;
                            const cat = data.categories.find(
                              (c) => c.id === ex.categoryId,
                            );
                            return (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() => {
                                  setSelectedExerciseId(ex.id);
                                  setExercisePickerOpen(false);
                                }}
                                className={`w-full text-left p-2 rounded-md text-xs flex items-center justify-between transition-colors ${
                                  isSelected
                                    ? "bg-primary/10 text-primary font-bold"
                                    : "hover:bg-muted/50 text-foreground"
                                }`}
                              >
                                <div className="truncate pr-2">
                                  <div className="truncate font-medium">
                                    {ex.name}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {cat?.name || "General"}
                                  </div>
                                </div>
                                {isSelected && (
                                  <Check className="size-3.5 text-primary shrink-0" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-6">
              {exerciseProgressionData.length === 0 ? (
                <div className="py-14 text-center text-xs text-muted-foreground space-y-2">
                  <Dumbbell className="size-8 mx-auto text-muted-foreground/30" />
                  <p>
                    No logged workout sets found for{" "}
                    <span className="font-semibold text-foreground">
                      &ldquo;{selectedExerciseObject?.name}&rdquo;
                    </span>{" "}
                    in this time range.
                  </p>
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={exerciseProgressionData}
                      margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} unit="kg" />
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
                      <Line
                        type="monotone"
                        dataKey="maxWeight"
                        name="Max Weight (kg)"
                        stroke="#f97316"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="totalVolume"
                        name="Session Volume (kg)"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: DAILY STEPS & MOVEMENT ACTIVITY */}
        <TabsContent value="steps" className="space-y-6 pt-2">
          {/* Top Aggregate Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="rounded-xl border bg-card p-3.5 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium">Daily Average</span>
                <Footprints className="size-3.5 text-primary" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {stepStats.avgSteps.toLocaleString()}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  steps/day
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Goal: {(profile?.dailySteps || 10000).toLocaleString()}
              </p>
            </Card>

            <Card className="rounded-xl border bg-card p-3.5 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium">Total Steps</span>
                <Target className="size-3.5 text-blue-500" />
              </div>
              <div className="text-xl font-bold font-mono text-blue-500">
                {stepStats.totalSteps.toLocaleString()}
              </div>
              <p className="text-[10px] text-muted-foreground">
                Across {filteredStepLogs.length} logged days
              </p>
            </Card>

            <Card className="rounded-xl border bg-card p-3.5 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium">Estimated Distance</span>
                <MapPin className="size-3.5 text-emerald-500" />
              </div>
              <div className="text-xl font-bold font-mono text-emerald-600">
                {stepStats.totalDistKm.toLocaleString()}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  km
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Active walking distance
              </p>
            </Card>

            <Card className="rounded-xl border bg-card p-3.5 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium">Active Burn</span>
                <Flame className="size-3.5 text-amber-500" />
              </div>
              <div className="text-xl font-bold font-mono text-amber-500">
                {stepStats.totalCals.toLocaleString()}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  kcal
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Caloric movement energy
              </p>
            </Card>
          </div>

          {/* Daily Steps Trend Chart Card */}
          <Card className="rounded-xl border bg-card shadow-xs">
            <CardHeader className="border-b pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Footprints className="size-4 text-primary" />
                  Daily Steps Progression & Goal Tracking
                </CardTitle>
                <CardDescription className="text-xs">
                  Daily step volume vs your target goal (
                  {(profile?.dailySteps || 10000).toLocaleString()} steps).
                </CardDescription>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {renderTimeFilterButtons(stepsRange, setStepsRange)}

                <Button
                  type="button"
                  size="xs"
                  onClick={() => {
                    setStepEntryToEdit(null);
                    setIsStepDialogOpen(true);
                  }}
                  className="gap-1 text-xs"
                >
                  <Plus className="size-3" />
                  Log Steps
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-6">
              {stepsChartData.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground space-y-3">
                  <Footprints className="size-8 mx-auto opacity-30 text-muted-foreground" />
                  <p>No daily step data recorded in this range.</p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setStepEntryToEdit(null);
                      setIsStepDialogOpen(true);
                    }}
                    className="gap-1.5 text-xs font-medium"
                  >
                    <Plus className="size-3.5" />
                    Log Steps for Today
                  </Button>
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stepsChartData}
                      margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} unit=" st" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(value) => [
                          `${Number(value).toLocaleString()} steps`,
                          "Steps",
                        ]}
                        labelFormatter={(label) => {
                          const item = stepsChartData.find(
                            (d) => d.date === label,
                          );
                          return item ? `${item.fullDate}` : String(label);
                        }}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
                      />
                      <ReferenceLine
                        y={profile?.dailySteps || 10000}
                        stroke="#f97316"
                        strokeDasharray="4 4"
                        label={{
                          value: `Goal: ${(profile?.dailySteps || 10000).toLocaleString()}`,
                          position: "insideTopRight",
                          fill: "#f97316",
                          fontSize: 10,
                        }}
                      />
                      <Bar
                        dataKey="steps"
                        name="Daily Steps"
                        fill="#3b82f6"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Daily Steps History Table */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              Logged Steps History ({stepLogs.length})
            </h3>

            <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
              {stepLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No step entries logged yet. Click &ldquo;+ Log Steps&rdquo; to
                  add your first entry.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-semibold border-b">
                      <tr>
                        <th className="p-3">Date</th>
                        <th className="p-3">Step Count</th>
                        <th className="p-3">Goal Progress</th>
                        <th className="p-3">Distance</th>
                        <th className="p-3">Calories</th>
                        <th className="p-3">Active Mins</th>
                        <th className="p-3">Notes</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {stepLogs.map((s) => {
                        const target = profile?.dailySteps || 10000;
                        const pct = Math.min(
                          100,
                          Math.round((s.steps / target) * 100),
                        );
                        const isHit = s.steps >= target;

                        return (
                          <tr
                            key={s.id}
                            className="hover:bg-muted/20 transition-colors"
                          >
                            <td className="p-3 font-mono font-medium text-foreground">
                              {s.date}
                            </td>
                            <td className="p-3 font-bold font-mono text-foreground">
                              {s.steps.toLocaleString()}
                            </td>
                            <td className="p-3">
                              <Badge
                                variant={isHit ? "default" : "secondary"}
                                className={`text-[10px] py-0 font-mono ${
                                  isHit
                                    ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                                    : ""
                                }`}
                              >
                                {pct}% {isHit ? "✓ Met" : ""}
                              </Badge>
                            </td>
                            <td className="p-3 font-mono text-muted-foreground">
                              {s.distanceKm
                                ? `${s.distanceKm} km`
                                : `${Math.round(s.steps * 0.00078 * 10) / 10} km`}
                            </td>
                            <td className="p-3 font-mono text-amber-500">
                              {s.caloriesBurned
                                ? `${s.caloriesBurned} kcal`
                                : `${Math.round(s.steps * 0.04)} kcal`}
                            </td>
                            <td className="p-3 font-mono text-muted-foreground">
                              {s.activeMinutes
                                ? `${s.activeMinutes} mins`
                                : `${Math.round(s.steps / 100)} mins`}
                            </td>
                            <td className="p-3 text-muted-foreground truncate max-w-37.5">
                              {s.notes || "—"}
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => {
                                    setStepEntryToEdit(s);
                                    setIsStepDialogOpen(true);
                                  }}
                                  className="text-muted-foreground hover:text-foreground"
                                >
                                  <Edit2 className="size-3" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => handleDeleteStepLog(s.id)}
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB 6: HISTORICAL BODY METRIC LOGS TABLE */}
        <TabsContent value="history" className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              Body Composition Log History ({bodyMetrics.length})
            </h3>

            <Button
              type="button"
              size="xs"
              onClick={() => {
                setEntryToEdit(null);
                setIsMetricDialogOpen(true);
              }}
              className="gap-1 text-xs"
            >
              <Plus className="size-3" />
              New Entry
            </Button>
          </div>

          <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
            {bodyMetrics.length === 0 ? (
              <div className="py-14 text-center text-xs text-muted-foreground space-y-3">
                <Scale className="size-8 mx-auto opacity-30" />
                <p>No historical body metrics logged yet.</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsMetricDialogOpen(true)}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Plus className="size-3.5" />
                  Log Your First Entry
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-semibold border-b">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Weight</th>
                      <th className="p-3">BMI</th>
                      <th className="p-3">Body Fat</th>
                      <th className="p-3">Muscle Rate</th>
                      <th className="p-3">Lean Mass</th>
                      <th className="p-3">Fat Mass</th>
                      <th className="p-3">Score</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {bodyMetrics.map((m) => (
                      <tr
                        key={m.id}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        <td className="p-3 font-mono font-medium text-foreground">
                          {m.date}
                        </td>
                        <td className="p-3 font-bold font-mono text-foreground">
                          {round(m.weight, 1)} kg
                        </td>
                        <td className="p-3">{m.bmi || "—"}</td>
                        <td className="p-3 font-semibold text-amber-500">
                          {m.bodyFatPercentage
                            ? `${m.bodyFatPercentage}%`
                            : "—"}
                        </td>
                        <td className="p-3 font-semibold text-indigo-500">
                          {m.muscleRate ? `${m.muscleRate}%` : "—"}
                        </td>
                        <td className="p-3 font-semibold text-blue-500">
                          {m.weightWithoutFat
                            ? `${m.weightWithoutFat} kg`
                            : "—"}
                        </td>
                        <td className="p-3 font-semibold text-rose-500">
                          {m.fatMass ? `${m.fatMass} kg` : "—"}
                        </td>
                        <td className="p-3 font-bold font-mono text-primary">
                          {m.bodyScore ? `${m.bodyScore}/100` : "—"}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => {
                                setEntryToEdit(m);
                                setIsMetricDialogOpen(true);
                              }}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <Edit2 className="size-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleDeleteMetric(m.id)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Body Metric Dialog */}
      <BodyMetricDialog
        open={isMetricDialogOpen}
        onOpenChange={setIsMetricDialogOpen}
        entryToEdit={entryToEdit}
      />

      {/* Step Log Dialog */}
      <StepLogDialog
        open={isStepDialogOpen}
        onOpenChange={setIsStepDialogOpen}
        entryToEdit={stepEntryToEdit}
      />
    </div>
  );
}
