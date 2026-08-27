"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  FileJson,
  QrCode,
  RotateCcw,
  Scale,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { restartAppWalkthrough } from "./app-walkthrough";
import { GOAL_OPTIONS } from "@/lib/constants";
import { deriveFullBodyMetrics } from "@/lib/body-metrics-math";
import { exportJson, mergeData, parseJsonFile } from "@/lib/storage";
import {
  cmToFeetAndInches,
  createId,
  feetAndInchesToCm,
  kgToLb,
  lbToKg,
  round,
  todayKey,
} from "@/lib/utils";
import type {
  BodyMetricEntry,
  Gender,
  Goal,
  IronForgeData,
  NutritionGoals,
  UnitSystem,
  WeekStartsOn,
} from "@/lib/types";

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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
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
import { QrScannerModal } from "./qr-scanner-modal";

export function ProfileSettingsView() {
  const { data, replaceData, resetData } = useIronForge();
  const profile = data.profile;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [pendingImportData, setPendingImportData] =
    useState<IronForgeData | null>(null);
  const [showResetAlert, setShowResetAlert] = useState(false);

  // QR Gate setup state (directly reactive with store)
  const [qrModalTarget, setQrModalTarget] = useState<"entry" | "exit" | null>(
    null,
  );
  const entryQrPayload = profile?.entryQrPayload || "";
  const exitQrPayload = profile?.exitQrPayload || "";

  const [firstName, setFirstName] = useState(profile?.firstName || "");
  const [gymName, setGymName] = useState(profile?.gymName || "");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(
    profile?.unitSystem || "metric",
  );
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartsOn>(
    profile?.weekStartsOn || "monday",
  );
  const [gender, setGender] = useState<Gender>(
    profile?.gender || "prefer_not_to_say",
  );

  // Units
  const initialWeight = profile?.weight
    ? unitSystem === "imperial"
      ? String(round(kgToLb(profile.weight), 1))
      : String(profile.weight)
    : "";

  const initialGoalWeight = profile?.goalWeight
    ? unitSystem === "imperial"
      ? String(round(kgToLb(profile.goalWeight), 1))
      : String(profile.goalWeight)
    : "";

  const initialHeightCm = profile?.height ? String(profile.height) : "";
  const initialFtIn = profile?.height
    ? cmToFeetAndInches(profile.height)
    : { feet: 5, inches: 10 };

  const [weight, setWeight] = useState(initialWeight);
  const [goalWeight, setGoalWeight] = useState(initialGoalWeight);
  const [heightCm, setHeightCm] = useState(initialHeightCm);
  const [heightFeet, setHeightFeet] = useState(String(initialFtIn.feet));
  const [heightInches, setHeightInches] = useState(String(initialFtIn.inches));
  const [age, setAge] = useState(profile?.age ? String(profile.age) : "");
  const [dailySteps, setDailySteps] = useState(
    profile?.dailySteps ? String(profile.dailySteps) : "10000",
  );
  const [goals, setGoals] = useState<Goal[]>(profile?.goals || []);

  // Nutrition Goals state
  const [targetCalories, setTargetCalories] = useState(
    profile?.nutritionGoals?.targetCalories
      ? String(profile.nutritionGoals.targetCalories)
      : "2200",
  );
  const [targetProtein, setTargetProtein] = useState(
    profile?.nutritionGoals?.targetProtein
      ? String(profile.nutritionGoals.targetProtein)
      : "150",
  );
  const [targetCarbs, setTargetCarbs] = useState(
    profile?.nutritionGoals?.targetCarbs
      ? String(profile.nutritionGoals.targetCarbs)
      : "220",
  );
  const [targetFat, setTargetFat] = useState(
    profile?.nutritionGoals?.targetFat
      ? String(profile.nutritionGoals.targetFat)
      : "65",
  );
  const [targetWaterMl, setTargetWaterMl] = useState(
    profile?.nutritionGoals?.targetWaterMl
      ? String(profile.nutritionGoals.targetWaterMl)
      : "3000",
  );

  const toggleGoal = (goalId: Goal) => {
    setGoals((curr) =>
      curr.includes(goalId)
        ? curr.filter((g) => g !== goalId)
        : [...curr, goalId],
    );
  };

  const handleUnitChange = (newUnit: UnitSystem) => {
    if (newUnit === unitSystem) return;

    if (newUnit === "imperial") {
      const wKg = Number(weight);
      const gwKg = Number(goalWeight);
      const hCm = Number(heightCm);

      if (Number.isFinite(wKg) && wKg > 0) {
        setWeight(String(round(kgToLb(wKg), 1)));
      }
      if (Number.isFinite(gwKg) && gwKg > 0) {
        setGoalWeight(String(round(kgToLb(gwKg), 1)));
      }
      if (Number.isFinite(hCm) && hCm > 0) {
        const fi = cmToFeetAndInches(hCm);
        setHeightFeet(String(fi.feet));
        setHeightInches(String(fi.inches));
      }
    } else {
      const wLb = Number(weight);
      const gwLb = Number(goalWeight);
      const ft = Number(heightFeet);
      const inc = Number(heightInches);

      if (Number.isFinite(wLb) && wLb > 0) {
        setWeight(String(round(lbToKg(wLb), 1)));
      }
      if (Number.isFinite(gwLb) && gwLb > 0) {
        setGoalWeight(String(round(lbToKg(gwLb), 1)));
      }
      if (Number.isFinite(ft) && Number.isFinite(inc)) {
        setHeightCm(String(round(feetAndInchesToCm(ft, inc), 1)));
      }
    }

    setUnitSystem(newUnit);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();

    const wNum = Number(weight);
    const weightKg = unitSystem === "metric" ? wNum : lbToKg(wNum);

    const hNum =
      unitSystem === "metric"
        ? Number(heightCm)
        : feetAndInchesToCm(Number(heightFeet), Number(heightInches));

    let goalWeightKg: number | null = null;
    if (goalWeight.trim()) {
      const gwNum = Number(goalWeight);
      goalWeightKg = unitSystem === "metric" ? gwNum : lbToKg(gwNum);
    }

    const nutritionGoals: NutritionGoals = {
      targetCalories: Number(targetCalories) || 2200,
      targetProtein: Number(targetProtein) || 150,
      targetCarbs: Number(targetCarbs) || 220,
      targetFat: Number(targetFat) || 65,
      targetWaterMl: Number(targetWaterMl) || 3000,
    };

    const savedWeight =
      Number.isFinite(weightKg) && weightKg > 0 ? round(weightKg, 2) : null;
    const savedHeight =
      Number.isFinite(hNum) && hNum > 0 ? round(hNum, 1) : null;

    let updatedMetrics = [...(data.bodyMetrics || [])];
    if (savedWeight) {
      const today = todayKey();
      const todayIdx = updatedMetrics.findIndex((m) => m.date === today);
      const derived = deriveFullBodyMetrics({
        weight: savedWeight,
        height: savedHeight,
        age: age ? Number(age) : null,
        gender,
        bodyFatPercentage: profile?.bodyFatPercentage,
      });
      const todayEntry: BodyMetricEntry = {
        id: todayIdx >= 0 ? updatedMetrics[todayIdx].id : createId("metric"),
        date: today,
        ...derived,
        weight: savedWeight,
        height: savedHeight,
      };
      if (todayIdx >= 0) {
        updatedMetrics[todayIdx] = todayEntry;
      } else {
        updatedMetrics = [todayEntry, ...updatedMetrics];
      }
      updatedMetrics.sort((a, b) => b.date.localeCompare(a.date));
    }

    replaceData({
      ...data,
      profile: {
        firstName: firstName.trim() || "Athlete",
        gymName: gymName.trim() || null,
        entryQrPayload: entryQrPayload.trim() || null,
        exitQrPayload: exitQrPayload.trim() || null,
        activeGymSession: profile?.activeGymSession || null,
        weight: savedWeight,
        height: savedHeight,
        age: age ? Number(age) : null,
        unitSystem,
        weekStartsOn,
        gender,
        goals,
        goalWeight: goalWeightKg ? round(goalWeightKg, 2) : null,
        dailySteps: dailySteps ? Number(dailySteps) : null,
        nutritionGoals,
      },
      bodyMetrics: updatedMetrics,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const imported = await parseJsonFile(file);
      setPendingImportData(imported);
    } catch (err: unknown) {
      alert(
        err instanceof Error
          ? err.message
          : "Failed to parse backup JSON file.",
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmReplaceImport = () => {
    if (!pendingImportData) return;
    replaceData(pendingImportData);
    setPendingImportData(null);
    setImportStatus(
      `✓ Successfully imported profile, ${pendingImportData.workouts.length} workouts, and ${pendingImportData.routines.length} routines!`,
    );
    setTimeout(() => setImportStatus(null), 5000);
  };

  const handleConfirmMergeImport = () => {
    if (!pendingImportData) return;
    const merged = mergeData(data, pendingImportData);
    replaceData(merged);
    setPendingImportData(null);
    setImportStatus(
      `✓ Successfully merged imported data with your current profile!`,
    );
    setTimeout(() => setImportStatus(null), 5000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Settings className="size-5 text-primary" />
          Profile & Preferences
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Customize your athlete profile, home gym, QR gate attendance, and
          manage data backups.
        </p>
      </div>

      {importStatus && (
        <div className="p-3.5 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-500 text-xs font-semibold flex items-center gap-2 animate-in fade-in-0">
          <span>{importStatus}</span>
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Personal Details */}
        <Card className="rounded-xl border bg-card shadow-xs">
          <CardHeader className="border-b pb-3.5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <User className="size-4 text-primary" />
              Athlete Information
            </CardTitle>
            <CardDescription className="text-xs">
              Stored locally on your machine.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-name">First Name</Label>
                <Input
                  id="p-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. John"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-gym">
                  Home Gym / Fitness Center (Optional)
                </Label>
                <Input
                  id="p-gym"
                  value={gymName}
                  onChange={(e) => setGymName(e.target.value)}
                  placeholder="e.g. Gold's Gym, PureGym, Iron Den"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-age">Age</Label>
                <Input
                  id="p-age"
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 25"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-gender">Gender</Label>
                <Select
                  value={gender || "prefer_not_to_say"}
                  onValueChange={(val: unknown) => {
                    if (typeof val === "string") setGender(val as Gender);
                  }}
                >
                  <SelectTrigger id="p-gender" className="w-full">
                    <span>
                      {gender === "male"
                        ? "Male"
                        : gender === "female"
                          ? "Female"
                          : gender === "non_binary"
                            ? "Non-binary"
                            : "Prefer not to say"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="non_binary">Non-binary</SelectItem>
                    <SelectItem value="prefer_not_to_say">
                      Prefer not to say
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-units">Unit Preference</Label>
                <Select
                  value={unitSystem}
                  onValueChange={(val: unknown) => {
                    if (typeof val === "string")
                      handleUnitChange(val as UnitSystem);
                  }}
                >
                  <SelectTrigger id="p-units" className="w-full">
                    <span>
                      {unitSystem === "metric"
                        ? "Metric (kg, cm)"
                        : "Imperial (lb, ft/in)"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="metric">Metric (kg, cm)</SelectItem>
                    <SelectItem value="imperial">
                      Imperial (lb, ft/in)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-week">Week Starts On</Label>
                <Select
                  value={weekStartsOn}
                  onValueChange={(val: unknown) => {
                    if (typeof val === "string")
                      setWeekStartsOn(val as WeekStartsOn);
                  }}
                >
                  <SelectTrigger id="p-week" className="w-full">
                    <span className="capitalize">{weekStartsOn}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monday">Monday</SelectItem>
                    <SelectItem value="sunday">Sunday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-steps">Daily Steps Goal</Label>
                <Input
                  id="p-steps"
                  type="number"
                  value={dailySteps}
                  onChange={(e) => setDailySteps(e.target.value)}
                  placeholder="10000"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-weight">
                  Body Weight ({unitSystem === "metric" ? "kg" : "lb"})
                </Label>
                <Input
                  id="p-weight"
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder={unitSystem === "metric" ? "75" : "165"}
                />
              </div>

              {unitSystem === "metric" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="p-height">Height (cm)</Label>
                  <Input
                    id="p-height"
                    type="number"
                    step="0.5"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="178"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Height (ft / in)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      value={heightFeet}
                      onChange={(e) => setHeightFeet(e.target.value)}
                      placeholder="5"
                    />
                    <Input
                      type="number"
                      value={heightInches}
                      onChange={(e) => setHeightInches(e.target.value)}
                      placeholder="10"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-goal-weight">
                  Goal Weight ({unitSystem === "metric" ? "kg" : "lb"})
                </Label>
                <Input
                  id="p-goal-weight"
                  type="number"
                  step="0.1"
                  value={goalWeight}
                  onChange={(e) => setGoalWeight(e.target.value)}
                  placeholder={unitSystem === "metric" ? "80" : "175"}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Gym Attendance & QR Scanner Gate Setup */}
        <Card className="rounded-xl border bg-card shadow-xs">
          <CardHeader className="border-b pb-3.5">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <QrCode className="size-4 text-primary" />
                  Gym QR Attendance & Gates (Optional)
                </CardTitle>
                <CardDescription className="text-xs">
                  Scan or snap a photo of the printed Entry and Exit QR codes at
                  your gym to enable instant 1-tap check-in and automated
                  workout duration tracking.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {/* Entry QR Card */}
              <div className="rounded-xl border bg-muted/15 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      🟢 Gym Entry QR
                    </span>
                    {entryQrPayload ? (
                      <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 text-[10px]">
                        ✓ Configured
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] text-muted-foreground"
                      >
                        Not Set
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Scanned when entering the gym to record your start time.
                  </p>
                  {entryQrPayload && (
                    <div className="p-2 rounded bg-background/80 border text-[10px] font-mono truncate text-muted-foreground">
                      Code: {entryQrPayload}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <Button
                    type="button"
                    variant={entryQrPayload ? "outline" : "default"}
                    size="xs"
                    onClick={() => setQrModalTarget("entry")}
                    className="gap-1.5 text-xs flex-1"
                  >
                    <QrCode className="size-3.5" />
                    {entryQrPayload
                      ? "Change / Re-scan"
                      : "Scan or Upload Photo"}
                  </Button>
                  {entryQrPayload && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => {
                        if (!profile) return;
                        replaceData({
                          ...data,
                          profile: {
                            ...profile,
                            entryQrPayload: null,
                          },
                        });
                      }}
                      className="text-destructive hover:bg-destructive/10"
                      title="Clear Entry QR"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Exit QR Card */}
              <div className="rounded-xl border bg-muted/15 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      🔴 Gym Exit QR
                    </span>
                    {exitQrPayload ? (
                      <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 text-[10px]">
                        ✓ Configured
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] text-muted-foreground"
                      >
                        Not Set
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Scanned when leaving the gym to calculate your total workout
                    duration.
                  </p>
                  {exitQrPayload && (
                    <div className="p-2 rounded bg-background/80 border text-[10px] font-mono truncate text-muted-foreground">
                      Code: {exitQrPayload}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <Button
                    type="button"
                    variant={exitQrPayload ? "outline" : "default"}
                    size="xs"
                    onClick={() => setQrModalTarget("exit")}
                    className="gap-1.5 text-xs flex-1"
                  >
                    <QrCode className="size-3.5" />
                    {exitQrPayload
                      ? "Change / Re-scan"
                      : "Scan or Upload Photo"}
                  </Button>
                  {exitQrPayload && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => {
                        if (!profile) return;
                        replaceData({
                          ...data,
                          profile: {
                            ...profile,
                            exitQrPayload: null,
                          },
                        });
                      }}
                      className="text-destructive hover:bg-destructive/10"
                      title="Clear Exit QR"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Daily Nutrition & Macro Targets Card */}
        <Card className="rounded-xl border bg-card shadow-xs">
          <CardHeader className="border-b pb-3.5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <UtensilsCrossed className="size-4 text-primary" />
              Daily Nutrition & Macro Targets
            </CardTitle>
            <CardDescription className="text-xs">
              Configure your daily calorie, protein, carb, fat, and hydration
              goals.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="space-y-1 sm:col-span-1">
                <Label
                  htmlFor="t-cal"
                  className="text-xs font-bold text-orange-500"
                >
                  Target Calories
                </Label>
                <Input
                  id="t-cal"
                  type="number"
                  placeholder="2200"
                  value={targetCalories}
                  onChange={(e) => setTargetCalories(e.target.value)}
                  className="h-8 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1 sm:col-span-1">
                <Label
                  htmlFor="t-p"
                  className="text-xs font-bold text-blue-500"
                >
                  Protein (g)
                </Label>
                <Input
                  id="t-p"
                  type="number"
                  placeholder="150"
                  value={targetProtein}
                  onChange={(e) => setTargetProtein(e.target.value)}
                  className="h-8 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1 sm:col-span-1">
                <Label
                  htmlFor="t-c"
                  className="text-xs font-bold text-amber-500"
                >
                  Carbs (g)
                </Label>
                <Input
                  id="t-c"
                  type="number"
                  placeholder="220"
                  value={targetCarbs}
                  onChange={(e) => setTargetCarbs(e.target.value)}
                  className="h-8 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1 sm:col-span-1">
                <Label
                  htmlFor="t-f"
                  className="text-xs font-bold text-rose-500"
                >
                  Fats (g)
                </Label>
                <Input
                  id="t-f"
                  type="number"
                  placeholder="65"
                  value={targetFat}
                  onChange={(e) => setTargetFat(e.target.value)}
                  className="h-8 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1 sm:col-span-1">
                <Label
                  htmlFor="t-w"
                  className="text-xs font-bold text-cyan-600"
                >
                  Water (ml)
                </Label>
                <Input
                  id="t-w"
                  type="number"
                  placeholder="3000"
                  value={targetWaterMl}
                  onChange={(e) => setTargetWaterMl(e.target.value)}
                  className="h-8 text-xs font-mono font-bold"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Goals Selection */}
        <Card className="rounded-xl border bg-card shadow-xs">
          <CardHeader className="border-b pb-3.5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Scale className="size-4 text-primary" />
              Fitness Goals
            </CardTitle>
            <CardDescription className="text-xs">
              Select one or more targets you are pursuing.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {GOAL_OPTIONS.map((g) => {
                const selected = goals.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGoal(g.id)}
                    className={`flex items-start text-left gap-2.5 rounded-lg border p-3 text-xs transition-all ${
                      selected
                        ? "border-primary bg-primary/10 text-foreground font-medium shadow-2xs"
                        : "border-border bg-muted/10 text-muted-foreground hover:bg-muted/30"
                    }`}
                  >
                    <div
                      className={`size-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {selected && <span className="text-[10px]">✓</span>}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{g.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {g.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center gap-2">
          <Button type="submit">Save Profile Changes</Button>
          {savedSuccess && (
            <span className="text-xs text-emerald-500 font-medium animate-pulse">
              ✓ Profile saved successfully!
            </span>
          )}
        </div>
      </form>

      {/* Feature Walkthrough & Interactive Tour */}
      <Card className="rounded-xl border bg-card shadow-xs">
        <CardHeader className="border-b pb-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              App Feature Walkthrough
            </CardTitle>
            <CardDescription className="text-xs">
              Replay the guided spotlight tour to review all key features, QR
              gate check-ins, macro logging, and analytics.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => restartAppWalkthrough()}
            className="gap-2 text-xs font-semibold shrink-0 self-start sm:self-auto"
          >
            <Sparkles className="size-3.5 text-primary" />
            Start Interactive Tour
          </Button>
        </CardHeader>
      </Card>

      {/* JSON Import / Export & Device Sync Section */}
      <Card className="rounded-xl border bg-card shadow-xs">
        <CardHeader className="border-b pb-3.5">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileJson className="size-4 text-primary" />
            Data Backup & Cross-Device Sync
          </CardTitle>
          <CardDescription className="text-xs">
            Export your entire Stärke data to JSON to back up or transfer
            everything to another phone, laptop, or browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Export JSON */}
            <div className="rounded-xl border bg-muted/15 p-4 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Download className="size-4 text-primary" />
                  <h4 className="font-semibold text-xs text-foreground">
                    Export Full Backup (JSON)
                  </h4>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Downloads a complete JSON file containing your athlete
                  profile, all {data.exercises.length} exercises,{" "}
                  {data.routines.length} routines, and {data.workouts.length}{" "}
                  logged workouts.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => exportJson(data)}
                className="gap-2 text-xs font-medium w-full sm:w-auto"
              >
                <Download className="size-3.5" />
                Export Backup File
              </Button>
            </div>

            {/* Import JSON */}
            <div className="rounded-xl border bg-muted/15 p-4 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Upload className="size-4 text-primary" />
                  <h4 className="font-semibold text-xs text-foreground">
                    Import Backup (JSON)
                  </h4>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Upload a previously saved Stärke `.json` backup file from
                  another device or backup drive.
                </p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-2 text-xs font-medium w-full sm:w-auto"
                >
                  <Upload className="size-3.5" />
                  Choose Backup File
                </Button>
              </div>
            </div>
          </div>

          <div className="border-t pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                <AlertTriangle className="size-3.5" />
                Danger Zone
              </p>
              <p className="text-[11px] text-muted-foreground">
                Reset your profile, workouts, and routines back to factory
                defaults.
              </p>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setShowResetAlert(true)}
              className="gap-1.5 text-xs shrink-0"
            >
              <RotateCcw className="size-3.5" />
              Reset All Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* QR Scanner Setup Modal */}
      <QrScannerModal
        open={Boolean(qrModalTarget)}
        onOpenChange={(open) => {
          if (!open) setQrModalTarget(null);
        }}
        title={
          qrModalTarget === "entry"
            ? "Register Gym Entry QR"
            : "Register Gym Exit QR"
        }
        description={
          qrModalTarget === "entry"
            ? "Point your camera at the gym's entry QR on the wall or upload a photo of it."
            : "Point your camera at the gym's exit QR on the wall or upload a photo of it."
        }
        onScanSuccess={(decodedText) => {
          if (!profile) return;
          const trimmed = decodedText.trim();
          if (qrModalTarget === "entry") {
            replaceData({
              ...data,
              profile: {
                ...profile,
                entryQrPayload: trimmed || null,
              },
            });
          } else if (qrModalTarget === "exit") {
            replaceData({
              ...data,
              profile: {
                ...profile,
                exitQrPayload: trimmed || null,
              },
            });
          }
          setQrModalTarget(null);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
        }}
      />

      {/* Import Choice Alert Dialog */}
      <AlertDialog
        open={Boolean(pendingImportData)}
        onOpenChange={(open) => {
          if (!open) setPendingImportData(null);
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Import Backup Data</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <span>The selected backup file contains:</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="secondary" className="text-[10px]">
                  👤{" "}
                  {pendingImportData?.profile?.firstName || "Athlete Profile"}
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  🏋️ {pendingImportData?.exercises?.length || 0} Exercises
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  📅 {pendingImportData?.routines?.length || 0} Routines
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  📊 {pendingImportData?.workouts?.length || 0} Workouts
                </Badge>
              </div>
              <span className="block pt-1 text-xs">
                How would you like to apply this backup?
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleConfirmMergeImport}
            >
              Merge with Current
            </Button>
            <AlertDialogAction onClick={handleConfirmReplaceImport}>
              Replace All Data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Confirmation Alert Dialog */}
      <AlertDialog open={showResetAlert} onOpenChange={setShowResetAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset All Data</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reset all data? This will erase all your
              logged workouts, custom routines, and athlete settings. This
              action cannot be undone unless you have exported a JSON backup.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                resetData();
                setShowResetAlert(false);
              }}
            >
              Reset Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
