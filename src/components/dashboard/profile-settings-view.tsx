"use client";

import { useState } from "react";
import { RotateCcw, Scale, Settings, User } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { GOAL_OPTIONS } from "@/lib/constants";
import {
  cmToFeetAndInches,
  feetAndInchesToCm,
  kgToLb,
  lbToKg,
  round,
} from "@/lib/utils";
import type { Gender, Goal, UnitSystem, WeekStartsOn } from "@/lib/types";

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
  SelectValue,
} from "@/components/ui/select";

export function ProfileSettingsView() {
  const { data, replaceData, resetData } = useIronForge();
  const profile = data.profile;

  const [savedSuccess, setSavedSuccess] = useState(false);

  const [firstName, setFirstName] = useState(profile?.firstName || "");
  const [gymName, setGymName] = useState(profile?.gymName || "");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(
    profile?.unitSystem || "metric",
  );
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartsOn>(
    profile?.weekStartsOn || "monday",
  );
  const [gender] = useState<Gender>(profile?.gender || "prefer_not_to_say");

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

    replaceData({
      ...data,
      profile: {
        firstName: firstName.trim() || "Athlete",
        gymName: gymName.trim() || null,
        weight:
          Number.isFinite(weightKg) && weightKg > 0 ? round(weightKg, 2) : null,
        height: Number.isFinite(hNum) && hNum > 0 ? round(hNum, 1) : null,
        age: age ? Number(age) : null,
        unitSystem,
        weekStartsOn,
        gender,
        goals,
        goalWeight: goalWeightKg ? round(goalWeightKg, 2) : null,
        dailySteps: dailySteps ? Number(dailySteps) : null,
      },
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Settings className="size-5 text-primary" />
          Profile & Preferences
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Customize your athlete profile, home gym, unit measurements, and
          fitness goals.
        </p>
      </div>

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
                  placeholder="e.g. Abhirup"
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
                <Label htmlFor="p-units">Unit Preference</Label>
                <Select
                  value={unitSystem}
                  onValueChange={(val: unknown) => {
                    if (typeof val === "string")
                      handleUnitChange(val as UnitSystem);
                  }}
                >
                  <SelectTrigger id="p-units" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="metric">Metric (kg, cm)</SelectItem>
                    <SelectItem value="imperial">
                      Imperial (lb, ft/in)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monday">Monday</SelectItem>
                    <SelectItem value="sunday">Sunday</SelectItem>
                  </SelectContent>
                </Select>
              </div>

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

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button type="submit">Save Changes</Button>
            {savedSuccess && (
              <span className="text-xs text-emerald-600 font-medium animate-pulse">
                ✓ Profile saved!
              </span>
            )}
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              if (
                window.confirm(
                  "Are you sure you want to reset all data? This cannot be undone.",
                )
              ) {
                resetData();
              }
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset All Data
          </Button>
        </div>
      </form>
    </div>
  );
}
