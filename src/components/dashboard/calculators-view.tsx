"use client";

import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Calculator,
  Check,
  ChevronRight,
  Dumbbell,
  Flame,
  Percent,
  RotateCcw,
  SlidersHorizontal,
  Utensils,
  Zap,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import {
  ACTIVITY_LEVEL_OPTIONS,
  calculateBmi,
  calculateBmrMifflin,
  calculateCalorieTargets,
  calculateMacroDistribution,
  calculateOneRepMax,
  calculateTdee,
  getBmiCategory,
  kcalToKj,
  kjToKcal,
  type MacroSplitType,
} from "@/lib/body-metrics-math";
import { feetAndInchesToCm, kgToLb, lbToKg, round } from "@/lib/utils";
import type { ActivityLevel, Gender } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const MACRO_STYLE_OPTIONS: {
  id: MacroSplitType;
  title: string;
  split: string;
  description: string;
  badge: string;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}[] = [
  {
    id: "high_protein",
    title: "High Protein",
    split: "40% P / 35% C / 25% F",
    description:
      "Optimal for muscle hypertrophy, athletic recovery, and strength progression.",
    badge: "Hypertrophy & Strength",
    proteinPct: 40,
    carbsPct: 35,
    fatPct: 25,
  },
  {
    id: "balanced",
    title: "Balanced Athletic",
    split: "30% P / 40% C / 30% F",
    description:
      "Standard balanced athletic distribution for endurance, performance, and daily stamina.",
    badge: "All-Round Fitness",
    proteinPct: 30,
    carbsPct: 40,
    fatPct: 30,
  },
  {
    id: "low_carb",
    title: "Low Carb",
    split: "40% P / 20% C / 40% F",
    description:
      "Fat shredding, appetite control, and insulin management for lean cutting phases.",
    badge: "Fat Loss & Cutting",
    proteinPct: 40,
    carbsPct: 20,
    fatPct: 40,
  },
  {
    id: "keto",
    title: "Ketogenic",
    split: "25% P / 5% C / 70% F",
    description:
      "High fat, moderate protein, ultra-low carb for sustained nutritional ketosis.",
    badge: "Ketogenic Protocol",
    proteinPct: 25,
    carbsPct: 5,
    fatPct: 70,
  },
];

export function CalculatorsView() {
  const { data, replaceData } = useIronForge();
  const profile = data.profile;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  const [activeTab, setActiveTab] = useState<
    "calorie" | "macro" | "energy" | "onerm"
  >("calorie");

  // Calorie Calculator State
  const [unitMode, setUnitMode] = useState<"metric" | "us">("metric");
  const [age, setAge] = useState<string>(
    profile?.age ? String(profile.age) : "25",
  );
  const [gender, setGender] = useState<Gender>(
    profile?.gender === "female" ? "female" : "male",
  );
  const [heightCm, setHeightCm] = useState<string>(
    profile?.height ? String(profile.height) : "180",
  );
  const [heightFeet, setHeightFeet] = useState<string>("5");
  const [heightInches, setHeightInches] = useState<string>("11");

  // Synchronized weight from bodyMetrics or profile
  const syncedWeight = useMemo(() => {
    const latest =
      data.bodyMetrics && data.bodyMetrics.length > 0
        ? data.bodyMetrics[0].weight
        : profile?.weight;
    return latest ? String(round(latest, 1)) : "75";
  }, [data.bodyMetrics, profile?.weight]);

  const [weight, setWeight] = useState<string>(syncedWeight);
  const [activity, setActivity] = useState<ActivityLevel>("moderate");
  const [isActivityDialogOpen, setIsActivityDialogOpen] = useState(false);

  const currentActivityConfig = useMemo(() => {
    return (
      ACTIVITY_LEVEL_OPTIONS.find((a) => a.key === activity) ||
      ACTIVITY_LEVEL_OPTIONS[3]
    );
  }, [activity]);

  const [appliedNotification, setAppliedNotification] = useState<string | null>(
    null,
  );

  // Calorie Calculation Results
  const parsedHeight = useMemo(() => {
    if (unitMode === "metric") {
      return Number(heightCm) || 180;
    }
    return feetAndInchesToCm(
      Number(heightFeet) || 5,
      Number(heightInches) || 10,
    );
  }, [unitMode, heightCm, heightFeet, heightInches]);

  const parsedWeightKg = useMemo(() => {
    const w = Number(weight) || 75;
    return unitMode === "metric" ? w : lbToKg(w);
  }, [unitMode, weight]);

  const calorieResults = useMemo(() => {
    const bmr = calculateBmrMifflin(
      parsedWeightKg,
      parsedHeight,
      Number(age) || 25,
      gender,
    );
    const tdee = calculateTdee(bmr, activity);
    const targets = calculateCalorieTargets(tdee);
    const bmi = calculateBmi(parsedWeightKg, parsedHeight);
    const bmiCat = getBmiCategory(bmi);

    return {
      bmr,
      tdee,
      targets,
      bmi,
      bmiCat,
    };
  }, [parsedWeightKg, parsedHeight, age, gender, activity]);

  const [selectedCalorieGoal, setSelectedCalorieGoal] =
    useState<string>("weightLoss");

  const bmiMetrics = useMemo(() => {
    const heightM = parsedHeight / 100;
    const bmi = calorieResults.bmi;
    const bmiCat = calorieResults.bmiCat;

    const minHealthyKg =
      heightM > 0 ? round(18.5 * (heightM * heightM), 1) : 50;
    const maxHealthyKg =
      heightM > 0 ? round(24.9 * (heightM * heightM), 1) : 75;

    const minHealthyDisplay =
      unitMode === "metric"
        ? `${minHealthyKg} kg`
        : `${round(kgToLb(minHealthyKg), 1)} lb`;
    const maxHealthyDisplay =
      unitMode === "metric"
        ? `${maxHealthyKg} kg`
        : `${round(kgToLb(maxHealthyKg), 1)} lb`;

    const bmiPrime = round(bmi / 25, 2);
    const ponderalIndex =
      heightM > 0
        ? round(parsedWeightKg / (heightM * heightM * heightM), 1)
        : 0;

    // Clamped BMI for Gauge (range 15 to 40)
    const clampedBmi = Math.min(40, Math.max(15, bmi));
    // Gauge needle rotation angle: -90deg (15) to +90deg (40)
    const needleAngle = -90 + ((clampedBmi - 15) / 25) * 180;

    return {
      bmi,
      bmiCat,
      minHealthyDisplay,
      maxHealthyDisplay,
      bmiPrime,
      ponderalIndex,
      needleAngle,
    };
  }, [
    parsedHeight,
    parsedWeightKg,
    calorieResults.bmi,
    calorieResults.bmiCat,
    unitMode,
  ]);

  // Macro Split Generator State
  const [macroCalories, setMacroCalories] = useState<string>("2200");
  const [macroStyle, setMacroStyle] = useState<MacroSplitType>("high_protein");
  const [isMacroStyleDialogOpen, setIsMacroStyleDialogOpen] = useState(false);

  const currentStyleConfig = useMemo(() => {
    return (
      MACRO_STYLE_OPTIONS.find((s) => s.id === macroStyle) ||
      MACRO_STYLE_OPTIONS[0]
    );
  }, [macroStyle]);

  const macroResults = useMemo(() => {
    const cal = Number(macroCalories) || 2200;
    return calculateMacroDistribution(cal, macroStyle);
  }, [macroCalories, macroStyle]);

  // Food Energy Converter State
  const [energyKcal, setEnergyKcal] = useState<string>("1");
  const [energyKj, setEnergyKj] = useState<string>("4.1868");

  const handleKcalChange = (val: string) => {
    setEnergyKcal(val);
    const num = Number(val);
    if (!isNaN(num)) {
      setEnergyKj(String(kcalToKj(num)));
    }
  };

  const handleKjChange = (val: string) => {
    setEnergyKj(val);
    const num = Number(val);
    if (!isNaN(num)) {
      setEnergyKcal(String(kjToKcal(num)));
    }
  };

  // 1-Rep Max State
  const [oneRmWeight, setOneRmWeight] = useState<string>("100");
  const [oneRmReps, setOneRmReps] = useState<string>("5");

  const oneRmResults = useMemo(() => {
    const w = Number(oneRmWeight) || 100;
    const r = Math.min(20, Math.max(1, Number(oneRmReps) || 1));
    return calculateOneRepMax(w, r);
  }, [oneRmWeight, oneRmReps]);

  // 1-Click Apply Calorie Target to Daily Nutrition Goals
  const handleApplyToDailyGoals = (targetKcal: number, goalLabel: string) => {
    const macros = calculateMacroDistribution(targetKcal, "high_protein");

    const updatedProfile = {
      ...(data.profile || {
        firstName: "Athlete",
        unitSystem: "metric" as const,
        weekStartsOn: "monday" as const,
        gender: "prefer_not_to_say" as const,
        goals: [],
        weight: parsedWeightKg,
        height: parsedHeight,
        goalWeight: null,
        dailySteps: null,
        age: Number(age) || null,
      }),
      nutritionGoals: {
        targetCalories: targetKcal,
        targetProtein: macros.proteinGrams,
        targetCarbs: macros.carbsGrams,
        targetFat: macros.fatGrams,
        targetWaterMl: data.profile?.nutritionGoals?.targetWaterMl || 3000,
      },
    };

    replaceData({
      ...data,
      profile: updatedProfile,
    });

    setAppliedNotification(
      `✓ ${goalLabel} (${targetKcal} kcal) applied to Food Log & Goals!`,
    );
    setTimeout(() => setAppliedNotification(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col gap-2 border-b pb-4">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Calculator className="size-6 text-primary" />
          Fitness & Health Calculators
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Calorie deficit/surplus engine, macro split generators, 1-Rep Max
          estimation, and energy converters.
        </p>
      </div>

      {appliedNotification && (
        <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 text-xs font-semibold flex items-center justify-between animate-in fade-in-50">
          <span className="flex items-center gap-1.5">
            <Check className="size-4" />
            {appliedNotification}
          </span>
          <button
            type="button"
            onClick={() => setAppliedNotification(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* Calculator Navigation Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(v as "calorie" | "macro" | "energy" | "onerm")
        }
        className="w-full space-y-4"
      >
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto w-full p-1.5 gap-1.5 bg-muted/40 rounded-xl">
          <TabsTrigger
            value="calorie"
            className="text-xs font-medium gap-1.5 px-2.5 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Flame className="size-3.5 shrink-0 text-amber-500" />
            <span className="truncate">Calorie Calculator</span>
          </TabsTrigger>
          <TabsTrigger
            value="macro"
            className="text-xs font-medium gap-1.5 px-2.5 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Utensils className="size-3.5 shrink-0 text-emerald-500" />
            <span className="sm:hidden truncate">Macro Split</span>
            <span className="hidden sm:inline truncate">
              Macro Split Generator
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="energy"
            className="text-xs font-medium gap-1.5 px-2.5 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <ArrowRightLeft className="size-3.5 shrink-0 text-blue-500" />
            <span className="sm:hidden truncate">Energy Converter</span>
            <span className="hidden sm:inline truncate">
              Food Energy Converter
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="onerm"
            className="text-xs font-medium gap-1.5 px-2.5 py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs justify-center"
          >
            <Dumbbell className="size-3.5 shrink-0 text-purple-500" />
            <span className="sm:hidden truncate">1-Rep Max</span>
            <span className="hidden sm:inline truncate">
              1-Rep Max Calculator
            </span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CALORIE CALCULATOR (CLEAN, PROFESSIONAL UI) */}
        <TabsContent value="calorie" className="space-y-6 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Inputs Box */}
            <Card className="lg:col-span-6 rounded-xl border bg-card shadow-xs">
              <CardHeader className="border-b pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Flame className="size-4 text-primary" />
                    Calorie Calculator
                  </CardTitle>
                  <div className="flex items-center rounded-lg border bg-muted/20 p-0.5">
                    <button
                      type="button"
                      onClick={() => setUnitMode("metric")}
                      className={`px-2.5 py-0.5 text-[11px] font-medium rounded-md transition-all ${
                        unitMode === "metric"
                          ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Metric Units
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnitMode("us")}
                      className={`px-2.5 py-0.5 text-[11px] font-medium rounded-md transition-all ${
                        unitMode === "us"
                          ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      US Units
                    </button>
                  </div>
                </div>
                <CardDescription className="text-xs">
                  Calculate maintenance, deficit, and surplus energy targets.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-4">
                {/* Age & Gender */}
                <div className="grid grid-cols-2 gap-4 items-center">
                  <div className="space-y-1">
                    <Label htmlFor="c-age" className="text-xs font-medium">
                      Age (ages 15 - 80)
                    </Label>
                    <Input
                      id="c-age"
                      type="number"
                      min="15"
                      max="80"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="h-8 text-xs font-mono font-semibold"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium block">Gender</Label>
                    <div className="flex items-center gap-4 pt-1">
                      <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <input
                          type="radio"
                          name="calc-gender"
                          checked={gender === "male"}
                          onChange={() => setGender("male")}
                          className="size-3.5 accent-primary"
                        />
                        Male
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <input
                          type="radio"
                          name="calc-gender"
                          checked={gender === "female"}
                          onChange={() => setGender("female")}
                          className="size-3.5 accent-primary"
                        />
                        Female
                      </label>
                    </div>
                  </div>
                </div>

                {/* Height & Weight */}
                <div className="grid grid-cols-2 gap-4">
                  {unitMode === "metric" ? (
                    <div className="space-y-1">
                      <Label htmlFor="c-ht" className="text-xs font-medium">
                        Height (cm)
                      </Label>
                      <Input
                        id="c-ht"
                        type="number"
                        placeholder="180"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">
                        Height (ft & in)
                      </Label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <Input
                          placeholder="ft"
                          value={heightFeet}
                          onChange={(e) => setHeightFeet(e.target.value)}
                          className="h-8 text-xs font-mono"
                        />
                        <Input
                          placeholder="in"
                          value={heightInches}
                          onChange={(e) => setHeightInches(e.target.value)}
                          className="h-8 text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label htmlFor="c-wt" className="text-xs font-medium">
                      Weight ({unitMode === "metric" ? "kg" : "lb"})
                    </Label>
                    <Input
                      id="c-wt"
                      type="number"
                      step="0.1"
                      placeholder={unitMode === "metric" ? "75" : "165"}
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="h-8 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                {/* Activity Level Dialog Trigger */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium">
                      Activity Level & Expenditure
                    </Label>
                    <button
                      type="button"
                      onClick={() => setIsActivityDialogOpen(true)}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1 font-semibold"
                    >
                      <SlidersHorizontal className="size-3" />
                      Change
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsActivityDialogOpen(true)}
                    className="w-full h-10 px-3 rounded-lg border bg-card hover:bg-muted/40 transition-colors flex items-center justify-between text-left group"
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-xs font-bold text-foreground truncate">
                          {currentActivityConfig.label}
                        </span>
                        <Badge
                          variant="secondary"
                          className="text-[9px] font-mono py-0 px-1.5 shrink-0"
                        >
                          {currentActivityConfig.multiplier}x
                        </Badge>
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                  </button>
                </div>

                {/* Activity Level Selection Dialog Modal */}
                <Dialog
                  open={isActivityDialogOpen}
                  onOpenChange={setIsActivityDialogOpen}
                >
                  <DialogContent className="sm:max-w-md max-w-[95vw] p-5 max-h-[85vh] overflow-y-auto">
                    <DialogHeader className="border-b pb-3">
                      <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                        <Flame className="size-4 text-primary" />
                        Select Daily Activity Level
                      </DialogTitle>
                      <DialogDescription className="text-xs">
                        Choose the activity tier that best matches your weekly
                        training and occupational movement.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-2 py-2">
                      {ACTIVITY_LEVEL_OPTIONS.map((opt) => {
                        const isSelected = activity === opt.key;
                        return (
                          <div
                            key={opt.key}
                            onClick={() => {
                              setActivity(opt.key);
                              setIsActivityDialogOpen(false);
                            }}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                              isSelected
                                ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                                : "border-border bg-card hover:bg-muted/40 hover:border-primary/40"
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-xs font-bold ${
                                    isSelected
                                      ? "text-primary"
                                      : "text-foreground"
                                  }`}
                                >
                                  {opt.label}
                                </span>
                                <Badge
                                  variant={isSelected ? "default" : "secondary"}
                                  className="text-[9px] py-0 px-1.5 font-mono"
                                >
                                  {opt.multiplier}x TDEE
                                </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                {opt.description}
                              </p>
                            </div>

                            <div
                              className={`size-4 rounded-full border flex items-center justify-center shrink-0 mt-1 transition-colors ${
                                isSelected
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-muted-foreground/40"
                              }`}
                            >
                              {isSelected && (
                                <Check className="size-2.5 stroke-[3]" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </DialogContent>
                </Dialog>

                <div className="pt-2 flex items-center justify-between border-t text-xs">
                  <div className="text-muted-foreground">
                    BMR:{" "}
                    <span className="font-bold text-foreground font-mono">
                      {calorieResults.bmr} kcal
                    </span>
                    {" · "}
                    BMI:{" "}
                    <span className="font-bold text-foreground font-mono">
                      {calorieResults.bmi}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setAge("25");
                      setHeightCm("180");
                      setWeight(syncedWeight);
                      setActivity("moderate");
                    }}
                    className="gap-1 text-xs text-muted-foreground"
                  >
                    <RotateCcw className="size-3" />
                    Reset
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Right Results & 1-Click Sync Table */}
            <Card className="lg:col-span-6 rounded-xl border bg-card shadow-xs flex flex-col justify-between">
              <CardHeader className="border-b pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold">
                    Estimated Calorie Targets
                  </CardTitle>
                  <Badge className="bg-primary text-primary-foreground text-xs font-mono font-bold">
                    TDEE: {calorieResults.tdee} kcal
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Select a target or click &ldquo;Apply&rdquo; to sync with your
                  daily Food Log & profile goals.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-2.5 flex-1">
                {[
                  {
                    key: "maintenance",
                    label: "Maintain Weight",
                    subtitle: "100% of daily energy expenditure · 0 kg/week",
                    kcal: calorieResults.targets.maintenance,
                    badge: "Maintenance",
                  },
                  {
                    key: "mildWeightLoss",
                    label: "Mild Weight Loss",
                    subtitle: "-250 kcal/day moderate deficit · 0.25 kg/week",
                    kcal: calorieResults.targets.mildWeightLoss,
                    badge: "-0.25 kg/wk",
                  },
                  {
                    key: "weightLoss",
                    label: "Weight Loss (0.5 kg / week) ★",
                    subtitle:
                      "-500 kcal/day standard fat loss deficit · 0.5 kg/week",
                    kcal: calorieResults.targets.weightLoss,
                    badge: "Recommended",
                  },
                  {
                    key: "extremeWeightLoss",
                    label: "Extreme Weight Loss",
                    subtitle:
                      "-1,000 kcal/day aggressive deficit · 1.0 kg/week",
                    kcal: calorieResults.targets.extremeWeightLoss,
                    badge: "-1.0 kg/wk",
                  },
                  {
                    key: "weightGain",
                    label: "Lean Muscle Gain",
                    subtitle:
                      "+250 to +500 kcal/day surplus · +0.25 to 0.5 kg/week",
                    kcal: calorieResults.targets.weightGain,
                    badge: "+0.25-0.5 kg/wk",
                  },
                ].map((target) => {
                  const isSelected = selectedCalorieGoal === target.key;
                  return (
                    <div
                      key={target.key}
                      onClick={() => {
                        setSelectedCalorieGoal(target.key);
                        setMacroCalories(String(target.kcal));
                      }}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? "border-primary/60 bg-primary/[0.04]"
                          : "border-border/50 bg-muted/10 hover:bg-muted/20 hover:border-border"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`size-3.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/30 bg-transparent"
                          }`}
                        >
                          {isSelected && (
                            <Check className="size-2 stroke-[3]" />
                          )}
                        </div>

                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-xs font-bold ${
                                isSelected
                                  ? "text-primary font-black"
                                  : "text-foreground"
                              }`}
                            >
                              {target.label}
                            </span>
                            <Badge
                              variant={isSelected ? "default" : "secondary"}
                              className="text-[9px] py-0 px-1.5 font-mono"
                            >
                              {target.badge}
                            </Badge>
                          </div>
                          <span className="text-[11px] text-muted-foreground block truncate">
                            {target.subtitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`text-sm font-bold font-mono ${
                            isSelected
                              ? "text-primary font-black text-base"
                              : "text-foreground"
                          }`}
                        >
                          {target.kcal}{" "}
                          <span className="text-[10px] font-normal text-muted-foreground">
                            kcal
                          </span>
                        </span>
                        <Button
                          type="button"
                          size="xs"
                          variant={isSelected ? "default" : "outline"}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCalorieGoal(target.key);
                            setMacroCalories(String(target.kcal));
                            handleApplyToDailyGoals(target.kcal, target.label);
                          }}
                          className="text-[11px] font-semibold"
                        >
                          {isSelected ? "✓ Applied" : "Apply"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* BMI VISUAL SCALE & SEMICIRCLE GAUGE (Exact Calculator.net Style) */}
          <Card className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <CardHeader className="border-b bg-muted/10 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Calculator className="size-4 text-primary" />
                  Body Mass Index (BMI) & Ideal Weight Analysis
                </CardTitle>
                <Badge
                  variant="outline"
                  className={`text-xs font-semibold ${bmiMetrics.bmiCat.badgeClass}`}
                >
                  {bmiMetrics.bmiCat.label}
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Standard WHO classification and healthy weight ranges based on
                your height and body mass.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 sm:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Left: SVG Semicircle Gauge Meter */}
                <div className="lg:col-span-6 flex flex-col items-center justify-center p-3 bg-muted/5 rounded-2xl border">
                  <div className="relative w-full max-w-[280px] h-[155px] flex items-center justify-center">
                    <svg
                      viewBox="0 0 280 150"
                      className="w-full h-full overflow-visible drop-shadow-xs"
                    >
                      {/* Gauge Background Arcs */}
                      {/* Underweight: 15 to 18.5 */}
                      <path
                        d="M 35 135 A 105 105 0 0 1 44.8 90.7 L 69.1 103.3 A 75 75 0 0 0 65 135 Z"
                        fill="#38bdf8"
                      />
                      {/* Normal Weight: 18.5 to 25.0 */}
                      <path
                        d="M 44.8 90.7 A 105 105 0 0 1 107.5 35.1 L 116.8 63.7 A 75 75 0 0 0 69.1 103.3 Z"
                        fill="#10b981"
                      />
                      {/* Overweight: 25.0 to 30.0 */}
                      <path
                        d="M 107.5 35.1 A 105 105 0 0 1 172.5 35.1 L 163.2 63.7 A 75 75 0 0 0 116.8 63.7 Z"
                        fill="#f59e0b"
                      />
                      {/* Obesity: 30.0 to 40.0 */}
                      <path
                        d="M 172.5 35.1 A 105 105 0 0 1 245 135 L 215 135 A 75 75 0 0 0 163.2 63.7 Z"
                        fill="#f43f5e"
                      />

                      {/* Text Labels on Arc */}
                      <text
                        x="32"
                        y="72"
                        fontSize="8"
                        fill="#94a3b8"
                        fontWeight="600"
                      >
                        Under
                      </text>
                      <text
                        x="76"
                        y="24"
                        fontSize="8"
                        fill="#10b981"
                        fontWeight="700"
                      >
                        Normal
                      </text>
                      <text
                        x="135"
                        y="20"
                        fontSize="8"
                        fill="#f59e0b"
                        fontWeight="700"
                      >
                        Over
                      </text>
                      <text
                        x="215"
                        y="72"
                        fontSize="8"
                        fill="#f43f5e"
                        fontWeight="700"
                      >
                        Obese
                      </text>

                      {/* Tick Marks & Values */}
                      <text
                        x="36"
                        y="146"
                        fontSize="7"
                        fill="#64748b"
                        fontWeight="600"
                      >
                        15
                      </text>
                      <text
                        x="46"
                        y="105"
                        fontSize="7"
                        fill="#64748b"
                        fontWeight="600"
                      >
                        18.5
                      </text>
                      <text
                        x="110"
                        y="55"
                        fontSize="7"
                        fill="#64748b"
                        fontWeight="600"
                      >
                        25
                      </text>
                      <text
                        x="168"
                        y="55"
                        fontSize="7"
                        fill="#64748b"
                        fontWeight="600"
                      >
                        30
                      </text>
                      <text
                        x="235"
                        y="146"
                        fontSize="7"
                        fill="#64748b"
                        fontWeight="600"
                      >
                        40
                      </text>

                      {/* Center Needle Indicator */}
                      <g
                        style={{
                          transform: `rotate(${bmiMetrics.needleAngle}deg)`,
                          transformOrigin: "140px 135px",
                          transition:
                            "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)",
                        }}
                      >
                        <line
                          x1="140"
                          y1="135"
                          x2="140"
                          y2="45"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          className="text-foreground"
                        />
                        <polygon
                          points="140,36 135,48 145,48"
                          fill="currentColor"
                          className="text-foreground"
                        />
                      </g>

                      {/* Center Hub Circle */}
                      <circle
                        cx="140"
                        cy="135"
                        r="9"
                        fill="currentColor"
                        className="text-foreground"
                      />
                      <circle
                        cx="140"
                        cy="135"
                        r="4"
                        fill="var(--background)"
                      />
                    </svg>
                  </div>

                  {/* Result Metric */}
                  <div className="text-center mt-2 space-y-0.5">
                    <div className="text-base sm:text-lg font-bold font-mono text-foreground flex items-center justify-center gap-1.5">
                      <span>BMI = {calorieResults.bmi} kg/m²</span>
                      <span
                        className={`text-xs font-semibold ${bmiMetrics.bmiCat.color}`}
                      >
                        ({bmiMetrics.bmiCat.label})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Medical Stats & WHO Breakdown Table */}
                <div className="lg:col-span-6 space-y-3.5">
                  <div className="space-y-1.5 bg-muted/15 p-3.5 rounded-xl border text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground font-medium">
                        • Healthy BMI Range:
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        18.5 – 24.9 kg/m²
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground font-medium">
                        • Healthy Weight for your height:
                      </span>
                      <span className="font-mono font-bold text-emerald-500">
                        {bmiMetrics.minHealthyDisplay} –{" "}
                        {bmiMetrics.maxHealthyDisplay}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground font-medium">
                        • BMI Prime:
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {bmiMetrics.bmiPrime}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          (&lt; 1.0 is healthy)
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-muted-foreground font-medium">
                        • Ponderal Index:
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {bmiMetrics.ponderalIndex} kg/m³
                      </span>
                    </div>
                  </div>

                  {/* WHO Classification Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center text-[10px]">
                    {[
                      {
                        label: "Underweight",
                        range: "< 18.5",
                        active: calorieResults.bmi < 18.5,
                        border: "border-sky-500",
                        text: "text-sky-400",
                      },
                      {
                        label: "Normal",
                        range: "18.5 – 24.9",
                        active:
                          calorieResults.bmi >= 18.5 && calorieResults.bmi < 25,
                        border: "border-emerald-500",
                        text: "text-emerald-400",
                      },
                      {
                        label: "Overweight",
                        range: "25 – 29.9",
                        active:
                          calorieResults.bmi >= 25 && calorieResults.bmi < 30,
                        border: "border-amber-500",
                        text: "text-amber-400",
                      },
                      {
                        label: "Obesity",
                        range: "≥ 30.0",
                        active: calorieResults.bmi >= 30,
                        border: "border-rose-500",
                        text: "text-rose-400",
                      },
                    ].map((tier, idx) => (
                      <div
                        key={idx}
                        className={`p-2 rounded-lg border transition-all ${
                          tier.active
                            ? `${tier.border} bg-muted/40 font-bold ring-1 ring-primary/40`
                            : "border-border/60 bg-muted/10 opacity-70"
                        }`}
                      >
                        <span
                          className={`block font-semibold ${tier.active ? tier.text : "text-foreground"}`}
                        >
                          {tier.label}
                        </span>
                        <span className="text-[9px] text-muted-foreground font-mono">
                          {tier.range}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: MACRO SPLIT GENERATOR */}
        <TabsContent value="macro" className="space-y-6 pt-2">
          <Card className="rounded-xl border bg-card p-5 space-y-5 shadow-xs">
            <CardHeader className="p-0 border-b pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Utensils className="size-4 text-primary" />
                Macro Split Generator
              </CardTitle>
              <CardDescription className="text-xs">
                Determine your optimal daily grams of Protein, Carbohydrates,
                and Fats based on calorie goals.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="m-cal"
                  className="text-xs font-bold text-foreground"
                >
                  Daily Calorie Target (kcal)
                </Label>
                <Input
                  id="m-cal"
                  type="number"
                  placeholder="2200"
                  value={macroCalories}
                  onChange={(e) => setMacroCalories(e.target.value)}
                  className="h-10 text-xs font-mono font-bold"
                />
              </div>

              {/* Dietary Macro Style Dialog Trigger */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground">
                    Dietary Macro Style
                  </Label>
                  <button
                    type="button"
                    onClick={() => setIsMacroStyleDialogOpen(true)}
                    className="text-[11px] text-primary hover:underline flex items-center gap-1 font-semibold"
                  >
                    <SlidersHorizontal className="size-3" />
                    Change
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsMacroStyleDialogOpen(true)}
                  className="w-full h-10 px-3 rounded-lg border bg-card hover:bg-muted/40 transition-colors flex items-center justify-between text-left group"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-xs font-bold text-foreground truncate">
                        {currentStyleConfig.title}
                      </span>
                      <Badge
                        variant="secondary"
                        className="text-[9px] font-mono py-0 px-1.5 shrink-0"
                      >
                        {currentStyleConfig.split}
                      </Badge>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                </button>
              </div>
            </div>

            {/* Dietary Macro Style Selection Dialog Modal */}
            <Dialog
              open={isMacroStyleDialogOpen}
              onOpenChange={setIsMacroStyleDialogOpen}
            >
              <DialogContent className="sm:max-w-md max-w-[95vw] p-5">
                <DialogHeader className="border-b pb-3">
                  <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                    <Utensils className="size-4 text-primary" />
                    Select Dietary Macro Style
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Choose a scientific macronutrient ratio tailored to your
                    training and physique goals.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-2.5 py-2">
                  {MACRO_STYLE_OPTIONS.map((style) => {
                    const isSelected = macroStyle === style.id;
                    return (
                      <div
                        key={style.id}
                        onClick={() => {
                          setMacroStyle(style.id);
                          setIsMacroStyleDialogOpen(false);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                          isSelected
                            ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                            : "border-border bg-card hover:bg-muted/40 hover:border-primary/40"
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-xs font-bold ${
                                isSelected ? "text-primary" : "text-foreground"
                              }`}
                            >
                              {style.title}
                            </span>
                            <Badge
                              variant={isSelected ? "default" : "secondary"}
                              className="text-[9px] py-0 px-1.5 font-mono"
                            >
                              {style.split}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">
                              · {style.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {style.description}
                          </p>
                        </div>

                        <div
                          className={`size-4 rounded-full border flex items-center justify-center shrink-0 mt-1 transition-colors ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {isSelected && (
                            <Check className="size-2.5 stroke-[3]" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </DialogContent>
            </Dialog>

            {/* Macro Grams Preview Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-4 rounded-xl border bg-muted/15 space-y-1 text-center">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Protein ({macroResults.proteinPct}%)
                </span>
                <div className="text-3xl font-bold font-mono text-foreground">
                  {macroResults.proteinGrams}g
                </div>
                <span className="text-[11px] text-muted-foreground block">
                  {macroResults.proteinCalories} kcal · 4 kcal/g
                </span>
              </div>

              <div className="p-4 rounded-xl border bg-muted/15 space-y-1 text-center">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Carbs ({macroResults.carbsPct}%)
                </span>
                <div className="text-3xl font-bold font-mono text-foreground">
                  {macroResults.carbsGrams}g
                </div>
                <span className="text-[11px] text-muted-foreground block">
                  {macroResults.carbsCalories} kcal · 4 kcal/g
                </span>
              </div>

              <div className="p-4 rounded-xl border bg-muted/15 space-y-1 text-center">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Fats ({macroResults.fatPct}%)
                </span>
                <div className="text-3xl font-bold font-mono text-foreground">
                  {macroResults.fatGrams}g
                </div>
                <span className="text-[11px] text-muted-foreground block">
                  {macroResults.fatCalories} kcal · 9 kcal/g
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="button"
                onClick={() => {
                  const calNum = Number(macroCalories) || 2200;
                  const updatedProfile = {
                    ...(data.profile || {
                      firstName: "Athlete",
                      unitSystem: "metric" as const,
                      weekStartsOn: "monday" as const,
                      gender: "prefer_not_to_say" as const,
                      goals: [],
                      weight: parsedWeightKg,
                      height: parsedHeight,
                      goalWeight: null,
                      dailySteps: null,
                      age: Number(age) || null,
                    }),
                    nutritionGoals: {
                      targetCalories: calNum,
                      targetProtein: macroResults.proteinGrams,
                      targetCarbs: macroResults.carbsGrams,
                      targetFat: macroResults.fatGrams,
                      targetWaterMl:
                        data.profile?.nutritionGoals?.targetWaterMl || 3000,
                    },
                  };
                  replaceData({ ...data, profile: updatedProfile });
                  setAppliedNotification(
                    `✓ Custom macro split (${calNum} kcal · ${macroResults.proteinGrams}g P) saved to profile!`,
                  );
                  setTimeout(() => setAppliedNotification(null), 4000);
                }}
                className="gap-2 font-medium text-xs"
              >
                <Check className="size-3.5" />
                Apply These Macros to My Daily Targets
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 3: FOOD ENERGY CONVERTER */}
        <TabsContent value="energy" className="space-y-6 pt-2">
          <Card className="rounded-xl border bg-card p-5 space-y-4 shadow-xs max-w-xl mx-auto">
            <CardHeader className="p-0 border-b pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <ArrowRightLeft className="size-4 text-primary" />
                Food Energy Converter
              </CardTitle>
              <CardDescription className="text-xs">
                Convert between Nutritional Calories (kcal) and Kilojoules (kJ).
                Standard: 1 kcal = 4.1868 kJ.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="e-kcal"
                  className="text-xs font-bold text-foreground flex items-center gap-1"
                >
                  <Flame className="size-3.5 text-primary" />
                  Calories (Nutritional, kcal)
                </Label>
                <Input
                  id="e-kcal"
                  type="number"
                  step="0.1"
                  value={energyKcal}
                  onChange={(e) => handleKcalChange(e.target.value)}
                  className="h-10 text-sm font-mono font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="e-kj"
                  className="text-xs font-bold text-foreground flex items-center gap-1"
                >
                  <Zap className="size-3.5 text-primary" />
                  Kilojoules (kJ)
                </Label>
                <Input
                  id="e-kj"
                  type="number"
                  step="0.1"
                  value={energyKj}
                  onChange={(e) => handleKjChange(e.target.value)}
                  className="h-10 text-sm font-mono font-bold"
                />
              </div>
            </div>

            <div className="rounded-lg bg-muted/20 p-3 text-xs text-muted-foreground flex items-center justify-between">
              <span>
                Formula:{" "}
                <span className="font-mono text-foreground font-semibold">
                  1 kcal = 4.1868 kJ
                </span>
              </span>
              <span>
                <span className="font-mono text-foreground font-semibold">
                  1 kJ = 0.2390 kcal
                </span>
              </span>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 4: 1-REP MAX CALCULATOR */}
        <TabsContent value="onerm" className="space-y-6 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 rounded-xl border bg-card p-5 space-y-4 shadow-xs">
              <CardHeader className="p-0 border-b pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Dumbbell className="size-4 text-primary" />
                  1-Rep Max (1RM) Estimator
                </CardTitle>
                <CardDescription className="text-xs">
                  Calculate maximum single-rep strength from your submaximal
                  sets using Brzycki, Epley, and Wathan formulas.
                </CardDescription>
              </CardHeader>

              <div className="space-y-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="orm-w"
                    className="text-xs font-bold text-foreground"
                  >
                    Weight Lifted ({unit})
                  </Label>
                  <Input
                    id="orm-w"
                    type="number"
                    step="0.5"
                    value={oneRmWeight}
                    onChange={(e) => setOneRmWeight(e.target.value)}
                    className="h-8 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="orm-r"
                    className="text-xs font-bold text-foreground"
                  >
                    Reps Completed (1 - 20)
                  </Label>
                  <Input
                    id="orm-r"
                    type="number"
                    min="1"
                    max="20"
                    value={oneRmReps}
                    onChange={(e) => setOneRmReps(e.target.value)}
                    className="h-8 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl border border-primary/40 bg-primary/5 text-center space-y-1">
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                  Estimated 1-Rep Max
                </span>
                <div className="text-3xl font-black font-mono text-primary">
                  {oneRmResults.average} {unit}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Brzycki: {oneRmResults.brzycki} · Epley: {oneRmResults.epley}{" "}
                  · Wathan: {oneRmResults.wathan}
                </div>
              </div>
            </Card>

            <Card className="lg:col-span-7 rounded-xl border bg-card p-5 space-y-4 shadow-xs">
              <CardHeader className="p-0 border-b pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Percent className="size-4 text-primary" />
                  Percentage Training Ranges
                </CardTitle>
                <CardDescription className="text-xs">
                  Working weight targets for hypertrophy, strength, and power
                  training cycles.
                </CardDescription>
              </CardHeader>

              <div className="divide-y rounded-lg border bg-background overflow-hidden text-xs">
                {oneRmResults.percentages.map((p) => (
                  <div
                    key={p.pct}
                    className="p-2.5 flex items-center justify-between hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="text-[10px] font-mono font-bold"
                      >
                        {p.pct}%
                      </Badge>
                      <span className="text-muted-foreground text-[11px]">
                        ~{p.repsEstimated}{" "}
                        {p.repsEstimated === 1 ? "rep" : "reps max"}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-foreground">
                      {p.weight} {unit}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
