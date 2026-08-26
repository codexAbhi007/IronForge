"use client";

import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Calculator,
  Check,
  Dumbbell,
  Flame,
  Percent,
  RotateCcw,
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
import { feetAndInchesToCm, lbToKg, round } from "@/lib/utils";
import type { ActivityLevel, Gender } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function CalculatorsView() {
  const { data, replaceData } = useIronForge();
  const profile = data.profile;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  const [activeTab, setActiveTab] = useState<"calorie" | "macro" | "energy" | "onerm">("calorie");

  // Calorie Calculator State
  const [unitMode, setUnitMode] = useState<"metric" | "us">("metric");
  const [age, setAge] = useState<string>(profile?.age ? String(profile.age) : "25");
  const [gender, setGender] = useState<Gender>(profile?.gender === "female" ? "female" : "male");
  const [heightCm, setHeightCm] = useState<string>(profile?.height ? String(profile.height) : "180");
  const [heightFeet, setHeightFeet] = useState<string>("5");
  const [heightInches, setHeightInches] = useState<string>("11");

  // Synchronized weight from bodyMetrics or profile
  const syncedWeight = useMemo(() => {
    const latest = data.bodyMetrics && data.bodyMetrics.length > 0 ? data.bodyMetrics[0].weight : profile?.weight;
    return latest ? String(round(latest, 1)) : "75";
  }, [data.bodyMetrics, profile?.weight]);

  const [weight, setWeight] = useState<string>(syncedWeight);
  const [activity, setActivity] = useState<ActivityLevel>("moderate");

  const [appliedNotification, setAppliedNotification] = useState<string | null>(null);

  // Calorie Calculation Results
  const parsedHeight = useMemo(() => {
    if (unitMode === "metric") {
      return Number(heightCm) || 180;
    }
    return feetAndInchesToCm(Number(heightFeet) || 5, Number(heightInches) || 10);
  }, [unitMode, heightCm, heightFeet, heightInches]);

  const parsedWeightKg = useMemo(() => {
    const w = Number(weight) || 75;
    return unitMode === "metric" ? w : lbToKg(w);
  }, [unitMode, weight]);

  const calorieResults = useMemo(() => {
    const bmr = calculateBmrMifflin(parsedWeightKg, parsedHeight, Number(age) || 25, gender);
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

  // Macro Split Generator State
  const [macroCalories, setMacroCalories] = useState<string>("2200");
  const [macroStyle, setMacroStyle] = useState<MacroSplitType>("high_protein");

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

    setAppliedNotification(`✓ ${goalLabel} (${targetKcal} kcal) applied to Food Log & Goals!`);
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
          Calorie deficit/surplus engine, macro split generators, 1-Rep Max estimation, and energy converters.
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
        onValueChange={(v) => setActiveTab(v as "calorie" | "macro" | "energy" | "onerm")}
        className="w-full space-y-4"
      >
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-9">
          <TabsTrigger value="calorie" className="text-xs font-medium gap-1.5">
            <Flame className="size-3.5" />
            Calorie Calculator
          </TabsTrigger>
          <TabsTrigger value="macro" className="text-xs font-medium gap-1.5">
            <Utensils className="size-3.5" />
            Macro Split Generator
          </TabsTrigger>
          <TabsTrigger value="energy" className="text-xs font-medium gap-1.5">
            <ArrowRightLeft className="size-3.5" />
            Food Energy Converter
          </TabsTrigger>
          <TabsTrigger value="onerm" className="text-xs font-medium gap-1.5">
            <Dumbbell className="size-3.5" />
            1-Rep Max Calculator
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
                      <Label className="text-xs font-medium">Height (ft & in)</Label>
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

                {/* Activity Level Dropdown */}
                <div className="space-y-1.5">
                  <Label htmlFor="c-act" className="text-xs font-medium">
                    Activity Level
                  </Label>
                  <Select
                    value={activity}
                    onValueChange={(val) => setActivity(val as ActivityLevel)}
                  >
                    <SelectTrigger id="c-act" className="h-9 text-xs">
                      <SelectValue placeholder="Select activity level" />
                    </SelectTrigger>
                    <SelectContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
                      {ACTIVITY_LEVEL_OPTIONS.map((opt) => (
                        <SelectItem key={opt.key} value={opt.key} className="text-xs py-2">
                          <div className="font-semibold text-foreground">{opt.label}</div>
                          <div className="text-[10px] text-muted-foreground">{opt.description}</div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-2 flex items-center justify-between border-t text-xs">
                  <div className="text-muted-foreground">
                    BMR: <span className="font-bold text-foreground font-mono">{calorieResults.bmr} kcal</span>
                    {" · "}
                    BMI: <span className="font-bold text-foreground font-mono">{calorieResults.bmi}</span>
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
                  Click &ldquo;Apply&rdquo; on any target to instantly update your daily Food Log goals.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-2.5 flex-1">
                {/* 1. Maintenance */}
                <div className="p-3 rounded-lg border bg-muted/10 flex items-center justify-between gap-3 hover:border-primary/40 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Maintain Weight
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      100% of daily energy expenditure
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-mono text-foreground">
                      {calorieResults.targets.maintenance} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleApplyToDailyGoals(calorieResults.targets.maintenance, "Maintain Weight")}
                      className="text-[11px] font-medium"
                    >
                      Apply
                    </Button>
                  </div>
                </div>

                {/* 2. Mild Weight Loss */}
                <div className="p-3 rounded-lg border bg-muted/10 flex items-center justify-between gap-3 hover:border-emerald-500/40 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Mild Weight Loss (0.25 kg / week)
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      -250 kcal/day moderate deficit
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-mono text-emerald-600">
                      {calorieResults.targets.mildWeightLoss} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleApplyToDailyGoals(calorieResults.targets.mildWeightLoss, "Mild Weight Loss")}
                      className="text-[11px] font-medium"
                    >
                      Apply
                    </Button>
                  </div>
                </div>

                {/* 3. Weight Loss */}
                <div className="p-3 rounded-lg border border-primary/40 bg-primary/5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Weight Loss (0.5 kg / week) ★
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      -500 kcal/day standard fat loss deficit
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black font-mono text-primary">
                      {calorieResults.targets.weightLoss} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => handleApplyToDailyGoals(calorieResults.targets.weightLoss, "Standard Weight Loss")}
                      className="text-[11px] font-semibold"
                    >
                      Apply
                    </Button>
                  </div>
                </div>

                {/* 4. Extreme Weight Loss */}
                <div className="p-3 rounded-lg border bg-muted/10 flex items-center justify-between gap-3 hover:border-rose-500/40 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Extreme Weight Loss (1 kg / week)
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      -1,000 kcal/day aggressive deficit
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-mono text-rose-600">
                      {calorieResults.targets.extremeWeightLoss} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleApplyToDailyGoals(calorieResults.targets.extremeWeightLoss, "Extreme Weight Loss")}
                      className="text-[11px] font-medium"
                    >
                      Apply
                    </Button>
                  </div>
                </div>

                {/* 5. Weight Gain */}
                <div className="p-3 rounded-lg border bg-muted/10 flex items-center justify-between gap-3 hover:border-blue-500/40 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Lean Muscle Gain (0.25 - 0.5 kg / week)
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      +250 to +500 kcal/day surplus
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-mono text-blue-600">
                      {calorieResults.targets.weightGain} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleApplyToDailyGoals(calorieResults.targets.weightGain, "Muscle Gain")}
                      className="text-[11px] font-medium"
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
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
                Determine your optimal daily grams of Protein, Carbohydrates, and Fats based on calorie goals.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="m-cal" className="text-xs font-bold text-foreground">
                  Daily Calorie Target (kcal)
                </Label>
                <Input
                  id="m-cal"
                  type="number"
                  placeholder="2200"
                  value={macroCalories}
                  onChange={(e) => setMacroCalories(e.target.value)}
                  className="h-9 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="m-sty" className="text-xs font-bold text-foreground">
                  Dietary Macro Style
                </Label>
                <Select
                  value={macroStyle}
                  onValueChange={(v) => setMacroStyle(v as MacroSplitType)}
                >
                  <SelectTrigger id="m-sty" className="h-9 text-xs w-full">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent className="w-[calc(100vw-2rem)] sm:w-[460px] max-w-full">
                    <SelectItem value="high_protein" className="text-xs py-2">
                      <div className="font-semibold text-foreground">High Protein (40% P / 35% C / 25% F)</div>
                      <div className="text-[10px] text-muted-foreground">Optimal for muscle hypertrophy and athletic recovery</div>
                    </SelectItem>
                    <SelectItem value="balanced" className="text-xs py-2">
                      <div className="font-semibold text-foreground">Balanced (30% P / 40% C / 30% F)</div>
                      <div className="text-[10px] text-muted-foreground">Standard balanced athletic distribution</div>
                    </SelectItem>
                    <SelectItem value="low_carb" className="text-xs py-2">
                      <div className="font-semibold text-foreground">Low Carb (40% P / 20% C / 40% F)</div>
                      <div className="text-[10px] text-muted-foreground">Fat shredding and insulin control</div>
                    </SelectItem>
                    <SelectItem value="keto" className="text-xs py-2">
                      <div className="font-semibold text-foreground">Ketogenic (25% P / 5% C / 70% F)</div>
                      <div className="text-[10px] text-muted-foreground">High fat, moderate protein, ultra-low carb</div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Macro Grams Preview Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-500/5 space-y-1 text-center">
                <span className="text-xs font-bold text-blue-500 uppercase tracking-wider block">
                  Protein ({macroResults.proteinPct}%)
                </span>
                <div className="text-3xl font-black font-mono text-blue-500">
                  {macroResults.proteinGrams}g
                </div>
                <span className="text-[11px] text-muted-foreground block">
                  {macroResults.proteinCalories} kcal (4 kcal/g)
                </span>
              </div>

              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-1 text-center">
                <span className="text-xs font-bold text-amber-500 uppercase tracking-wider block">
                  Carbs ({macroResults.carbsPct}%)
                </span>
                <div className="text-3xl font-black font-mono text-amber-500">
                  {macroResults.carbsGrams}g
                </div>
                <span className="text-[11px] text-muted-foreground block">
                  {macroResults.carbsCalories} kcal (4 kcal/g)
                </span>
              </div>

              <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 space-y-1 text-center">
                <span className="text-xs font-bold text-rose-500 uppercase tracking-wider block">
                  Fats ({macroResults.fatPct}%)
                </span>
                <div className="text-3xl font-black font-mono text-rose-500">
                  {macroResults.fatGrams}g
                </div>
                <span className="text-[11px] text-muted-foreground block">
                  {macroResults.fatCalories} kcal (9 kcal/g)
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
                      targetWaterMl: data.profile?.nutritionGoals?.targetWaterMl || 3000,
                    },
                  };
                  replaceData({ ...data, profile: updatedProfile });
                  setAppliedNotification(`✓ Custom macro split (${calNum} kcal · ${macroResults.proteinGrams}g P) saved to profile!`);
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
                Convert between Nutritional Calories (kcal) and Kilojoules (kJ). Standard: 1 kcal = 4.1868 kJ.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="e-kcal" className="text-xs font-bold text-foreground flex items-center gap-1">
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
                <Label htmlFor="e-kj" className="text-xs font-bold text-foreground flex items-center gap-1">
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
              <span>Formula: <span className="font-mono text-foreground font-semibold">1 kcal = 4.1868 kJ</span></span>
              <span><span className="font-mono text-foreground font-semibold">1 kJ = 0.2390 kcal</span></span>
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
                  Calculate maximum single-rep strength from your submaximal sets using Brzycki, Epley, and Wathan formulas.
                </CardDescription>
              </CardHeader>

              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="orm-w" className="text-xs font-bold text-foreground">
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
                  <Label htmlFor="orm-r" className="text-xs font-bold text-foreground">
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
                  Brzycki: {oneRmResults.brzycki} · Epley: {oneRmResults.epley} · Wathan: {oneRmResults.wathan}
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
                  Working weight targets for hypertrophy, strength, and power training cycles.
                </CardDescription>
              </CardHeader>

              <div className="divide-y rounded-lg border bg-background overflow-hidden text-xs">
                {oneRmResults.percentages.map((p) => (
                  <div
                    key={p.pct}
                    className="p-2.5 flex items-center justify-between hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] font-mono font-bold">
                        {p.pct}%
                      </Badge>
                      <span className="text-muted-foreground text-[11px]">
                        ~{p.repsEstimated} {p.repsEstimated === 1 ? "rep" : "reps max"}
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
